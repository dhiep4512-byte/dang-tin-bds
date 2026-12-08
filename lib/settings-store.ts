import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type SavedPage = {
  id: string;
  token: string;
  name?: string;
};

export type SavedSettings = {
  pages: SavedPage[];
  groups: string[];
  updatedAt: string;
};

const defaultSettings: SavedSettings = {
  pages: [],
  groups: [],
  updatedAt: new Date().toISOString(),
};

function getStoragePath() {
  return process.env.APP_STORAGE_PATH || path.join(process.cwd(), ".data", "settings.json");
}

function getSecretKey() {
  return process.env.APP_SECRET_KEY || "estate-social-studio-dev-secret";
}

function deriveKey() {
  return scryptSync(getSecretKey(), "estate-social-studio", 32);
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
    .map((item) => String(item ?? "").trim())
    .filter((item) => /^https?:\/\//.test(item));
}

export async function readSettings(): Promise<SavedSettings> {
  const storagePath = getStoragePath();
  const directory = path.dirname(storagePath);

  if (!existsSync(storagePath)) {
    mkdirSync(directory, { recursive: true });
    writeFileSync(storagePath, JSON.stringify(defaultSettings, null, 2), "utf8");
    return defaultSettings;
  }

  try {
    const raw = readFileSync(storagePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<SavedSettings>;
    const pages = normalizePages(parsed.pages);
    const groups = normalizeGroups(parsed.groups);
    return {
      pages: pages.map((page) => ({
        ...page,
        token: decryptValue(page.token),
      })),
      groups,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return defaultSettings;
  }
}

export async function writeSettings(nextSettings: Partial<SavedSettings>) {
  const storagePath = getStoragePath();
  const directory = path.dirname(storagePath);
  mkdirSync(directory, { recursive: true });

  const clean = {
    pages: normalizePages(nextSettings.pages).map((page) => ({
      ...page,
      token: encryptValue(page.token),
    })),
    groups: normalizeGroups(nextSettings.groups),
    updatedAt: new Date().toISOString(),
  };

  writeFileSync(storagePath, JSON.stringify(clean, null, 2), "utf8");

  return {
    pages: clean.pages.map((page) => ({
      ...page,
      token: decryptValue(page.token),
    })),
    groups: clean.groups,
    updatedAt: clean.updatedAt,
  };
}
