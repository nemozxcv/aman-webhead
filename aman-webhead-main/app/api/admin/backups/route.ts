import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { createContentBackup, listContentBackups } from "@/lib/content-backup-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    return NextResponse.json({ backups: await listContentBackups() }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read content backups.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  let body: unknown = {};
  try { body = await request.json(); } catch { /* Empty request uses the default label. */ }
  const label = typeof body === "object" && body !== null && "label" in body && typeof (body as { label?: unknown }).label === "string"
    ? (body as { label: string }).label
    : "Manual backup";
  try {
    const backup = await createContentBackup(label, { includeMedia: true });
    return NextResponse.json({ saved: true, backup, backups: await listContentBackups() }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create a content backup.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
