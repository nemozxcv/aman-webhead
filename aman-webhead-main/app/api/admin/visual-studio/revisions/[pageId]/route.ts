import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listVisualStudioRevisions } from "@/lib/visual-studio-publishing";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest, context: { params: Promise<{ pageId: string }> }) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) return NextResponse.json({ error: "Your admin session has expired." }, { status: 401 });
  try { const { pageId } = await context.params; return NextResponse.json({ revisions: await listVisualStudioRevisions(pageId) }, { headers: { "Cache-Control": "private, no-store" } }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to list revisions." }, { status: 400 }); }
}
