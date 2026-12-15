import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { resetDraftsToPublished, getDraftWorkflowStatus } from "@/lib/draft-content-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }
  try {
    await resetDraftsToPublished();
    return NextResponse.json({ discarded: true, status: await getDraftWorkflowStatus(), message: "All saved drafts have been discarded. Published content is unchanged." }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not discard draft changes." }, { status: 400 });
  }
}
