import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readDraftSiteSettings, writeDraftSiteSettings } from "@/lib/draft-content-store";
import { createContentBackup } from "@/lib/content-backup-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function isAuthorized(request: NextRequest) { return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value); }
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try { return NextResponse.json({ settings: await readDraftSiteSettings(), storage: "draft" }, { headers: { "Cache-Control": "private, no-store, max-age=0" } }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read website setting drafts." }, { status: 500 }); }
}
export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "The submitted settings are not valid JSON." }, { status: 400 }); }
  try {
    await createContentBackup("Before staging website settings changes");
    const settings = await writeDraftSiteSettings((body as { settings?: unknown })?.settings);
    return NextResponse.json({ saved: true, settings, storage: "draft", message: "Website settings saved as drafts. Publish them when ready." }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save website setting drafts." }, { status: 400 }); }
}
