import { NextResponse } from "next/server";

import { readSettingsByUser, writeSettingsByUser } from "@/lib/user-settings-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  const settings = await readSettingsByUser(userId);

  return NextResponse.json({
    userId,
    pages: settings.pages,
    groups: settings.groups,
    updatedAt: settings.updatedAt,
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const { userId } = await params;
    const payload = (await request.json()) as {
      pages?: Array<{ id?: string; token?: string; name?: string }>;
      groups?: Array<{ url?: string; name?: string }>;
    };

    const normalizedPages = (payload.pages ?? [])
      .filter((entry): entry is { id: string; token: string; name?: string } => Boolean(entry?.id && entry?.token))
      .map((entry) => ({
        id: String(entry.id).trim(),
        token: String(entry.token).trim(),
        name: entry.name ? String(entry.name).trim() : undefined,
      }));

    const normalizedGroups = (payload.groups ?? [])
      .filter((group): group is { url: string; name?: string } => Boolean(group?.url && /^https?:\/\//.test(group.url)))
      .map((group) => ({
        url: String(group.url).trim(),
        name: group.name ? String(group.name).trim() : undefined,
      }));

    const settings = await writeSettingsByUser(userId, {
      pages: normalizedPages,
      groups: normalizedGroups,
    });

    return NextResponse.json({
      success: true,
      userId,
      pages: settings.pages,
      groups: settings.groups,
      updatedAt: settings.updatedAt,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}
