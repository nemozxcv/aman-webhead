import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { restoreVisualStudioRevision } from "@/lib/visual-studio-publishing";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest, context: { params: Promise<{ pageId: string; revisionId: string }> }) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) return NextResponse.json({ error: "Your admin session has expired." }, { status: 401 });
  try { const { pageId, revisionId } = await context.params; return NextResponse.json(await restoreVisualStudioRevision(pageId, revisionId), { headers: { "Cache-Control": "private, no-store" } }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to restore revision." }, { status: 400 }); }
}
