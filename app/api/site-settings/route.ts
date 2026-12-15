import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readSiteSettings } from "@/lib/site-settings-store";
import { readDraftSiteSettings } from "@/lib/draft-content-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const previewRequested = request.nextUrl.searchParams.get("preview") === "1";
    const previewAuthorized = previewRequested && verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (previewRequested && !previewAuthorized) {
      return NextResponse.json({ error: "Your admin session is missing or has expired." }, { status: 401, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    }
    const settings = previewAuthorized ? await readDraftSiteSettings() : await readSiteSettings();
    return NextResponse.json({ settings, preview: Boolean(previewAuthorized) }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Website settings are temporarily unavailable." }, { status: 500 });
  }
}
