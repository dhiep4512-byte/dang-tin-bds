import { NextResponse } from "next/server";

import { readSettings, writeSettings } from "@/lib/settings-store";

export async function GET() {
  const settings = await readSettings();
  return NextResponse.json({
    pages: settings.pages,
    groups: settings.groups,
    updatedAt: settings.updatedAt,
  });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      pages?: Array<{ id?: string; token?: string; name?: string }>; 
      groups?: string[];
    };

    const normalizedPages = (payload.pages ?? [])
      .filter((entry): entry is { id: string; token: string; name?: string } => Boolean(entry?.id && entry?.token))
      .map((entry) => ({
        id: String(entry.id).trim(),
        token: String(entry.token).trim(),
        name: entry.name ? String(entry.name).trim() : undefined,
      }));

    const settings = await writeSettings({
      pages: normalizedPages,
      groups: payload.groups ?? [],
    });

    return NextResponse.json({
      success: true,
      pages: settings.pages,
      groups: settings.groups,
      updatedAt: settings.updatedAt,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
}
