import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import {
  readDraftProjects,
  readDraftSiteContent,
  readDraftSiteSettings,
} from "@/lib/draft-content-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const PRIVATE_NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
  Vary: "Cookie",
};

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;

  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json(
      {
        preview: false,
        code: "PREVIEW_AUTH_REQUIRED",
        error: "Your admin session is missing or has expired. Sign in again, then reopen the draft preview.",
      },
      { status: 401, headers: PRIVATE_NO_STORE },
    );
  }

  try {
    const [projects, content, siteSettings] = await Promise.all([
      readDraftProjects(),
      readDraftSiteContent(),
      readDraftSiteSettings(),
    ]);

    return NextResponse.json(
      {
        preview: true,
        projects,
        content,
        settings: {
          pageTitle: siteSettings.pageTitle,
          metaDescription: siteSettings.metaDescription,
        },
        loadedAt: new Date().toISOString(),
      },
      { headers: PRIVATE_NO_STORE },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Draft content could not be read.";
    return NextResponse.json(
      {
        preview: false,
        code: "PREVIEW_DRAFT_READ_FAILED",
        error: `Draft preview could not be loaded: ${message}`,
      },
      { status: 500, headers: PRIVATE_NO_STORE },
    );
  }
}
