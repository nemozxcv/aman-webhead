import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { getVisualStudioPublishingStatus, publishAllVisualStudioPages, publishVisualStudioPage } from "@/lib/visual-studio-publishing";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function authorized(request: NextRequest) { return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value); }
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Your admin session has expired." }, { status: 401 });
  try { return NextResponse.json(await getVisualStudioPublishingStatus(), { headers: { "Cache-Control": "private, no-store" } }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to read publishing status." }, { status: 500 }); }
}
export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Your admin session has expired." }, { status: 401 });
  try {
    const body = await request.json() as { action?: string; pageId?: string };
    if (body.action === "publish-page" && typeof body.pageId === "string") {
      const result = await publishVisualStudioPage(body.pageId);
      return NextResponse.json({ ...result, status: await getVisualStudioPublishingStatus() }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (body.action === "publish-all") {
      const result = await publishAllVisualStudioPages();
      return NextResponse.json({ ...result, status: await getVisualStudioPublishingStatus() }, { headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({ error: "Unsupported publishing action." }, { status: 400 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Publishing failed." }, { status: 400 }); }
}
