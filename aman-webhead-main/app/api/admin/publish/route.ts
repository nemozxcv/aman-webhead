import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { createContentBackup } from "@/lib/content-backup-store";
import { getDraftWorkflowStatus, publishAllDrafts } from "@/lib/draft-content-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }
  try {
    const before = await getDraftWorkflowStatus();
    if (!before.hasUnpublishedChanges) {
      return NextResponse.json({ published: false, message: "There are no saved draft changes to publish.", status: before });
    }
    await createContentBackup("Before global publish", { includeMedia: true });
    const result = await publishAllDrafts();
    const status = await getDraftWorkflowStatus();
    return NextResponse.json({ published: true, ...result, status, message: "All saved draft changes are now live." }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not publish draft changes." }, { status: 400 });
  }
}
