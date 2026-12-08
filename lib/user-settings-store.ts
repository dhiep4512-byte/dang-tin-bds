import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type UserPage = {
  id: string;
  token: string;
  name?: string;
};

export type UserGroup = {
  url: string;
  name?: string;
};

export type UserSettings = {
  pages: UserPage[];
  groups: UserGroup[];
  updatedAt: string;
};

function getStorageDir() {
  return path.join(process.cwd(), ".data", "users");
}

function getSecretKey() {
  return process.env.APP_SECRET_KEY || "estate-social-studio-dev-secret";
}

function deriveKey() {
  return scryptSync(getSecretKey(), "estate-social-studio-user", 32);
}

function encryptValue(value: string) {
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]).toString("base64");
}

function decryptValue(payload: string) {
  const buffer = Buffer.from(payload, "base64");
  const iv = buffer.subarray(0, 16);
  const encrypted = buffer.subarray(16, buffer.length - 16);
  const tag = buffer.subarray(buffer.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", deriveKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

function getUserPath(userId: string) {
  return path.join(getStorageDir(), `${sanitizeUserId(userId)}.json`);
}

function sanitizeUserId(userId: string) {
  return String(userId || "anonymous").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
}

function normalizePages(source: unknown) {
  if (!Array.isArray(source)) return [];
  return source
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      id: String(entry.id ?? "").trim(),
      token: String(entry.token ?? "").trim(),
      name: typeof entry.name === "string" ? entry.name.trim() : undefined,
    }))
    .filter((entry) => entry.id && entry.token);
}

function normalizeGroups(source: unknown) {
  if (!Array.isArray(source)) return [];
  return source
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      url: String(entry.url ?? "").trim(),
      name: typeof entry.name === "string" ? entry.name.trim() : undefined,
    }))
    .filter((entry) => /^https?:\/\//.test(entry.url));
}

export async function readSettingsByUser(userId: string): Promise<UserSettings> {
  const storagePath = getUserPath(userId);
  const directory = path.dirname(storagePath);
  mkdirSync(directory, { recursive: true });

  if (!existsSync(storagePath)) {
    const empty: UserSettings = {
      pages: [],
      groups: [],
      updatedAt: new Date().toISOString(),
    };
    writeFileSync(storagePath, JSON.stringify(empty, null, 2), "utf8");
    return empty;
  }

  try {
    const raw = JSON.parse(readFileSync(storagePath, "utf8")) as Partial<UserSettings>;
    const pages = normalizePages(raw.pages);
    const groups = normalizeGroups(raw.groups);

    return {
      pages: pages.map((page) => ({
        ...page,
        token: decryptValue(page.token),
      })),
      groups: groups.map((group) => ({
        ...group,
        url: group.url,
      })),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return { pages: [], groups: [], updatedAt: new Date().toISOString() };
  }
}

export async function writeSettingsByUser(userId: string, nextSettings: Partial<UserSettings>) {
  const storagePath = getUserPath(userId);
  const directory = path.dirname(storagePath);
  mkdirSync(directory, { recursive: true });

  const payload: UserSettings = {
    pages: normalizePages(nextSettings.pages).map((page) => ({
      ...page,
      token: encryptValue(page.token),
    })),
    groups: normalizeGroups(nextSettings.groups),
    updatedAt: new Date().toISOString(),
  };

  writeFileSync(storagePath, JSON.stringify(payload, null, 2), "utf8");

  return {
    pages: payload.pages.map((page) => ({
      ...page,
      token: decryptValue(page.token),
    })),
    groups: payload.groups,
    updatedAt: payload.updatedAt,
  };
}
