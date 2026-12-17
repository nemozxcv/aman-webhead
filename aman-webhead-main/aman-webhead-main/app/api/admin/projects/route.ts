import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readDraftProjects, writeDraftProjects } from "@/lib/draft-content-store";
import { createContentBackup } from "@/lib/content-backup-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function isAuthorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    return NextResponse.json({ projects: await readDraftProjects(), storage: "draft" }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read project drafts." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "The submitted project data is not valid JSON." }, { status: 400 }); }
  try {
    const record = body as { projects?: unknown };
    await createContentBackup("Before staging project changes");
    const projects = await writeDraftProjects(record?.projects);
    return NextResponse.json({ saved: true, projects, storage: "draft", message: "Project changes saved as drafts. Publish them when ready." }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save project drafts." }, { status: 400 });
  }
}
