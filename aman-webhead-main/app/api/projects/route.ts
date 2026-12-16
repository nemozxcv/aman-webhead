import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readProjects } from "@/lib/project-store";
import { readDraftProjects } from "@/lib/draft-content-store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const previewRequested = request.nextUrl.searchParams.get("preview") === "1";
    const previewAuthorized = previewRequested && verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (previewRequested && !previewAuthorized) {
      return NextResponse.json({ error: "Your admin session is missing or has expired." }, { status: 401, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    }
    const projects = previewAuthorized ? await readDraftProjects() : await readProjects();
    const visibleProjects = previewAuthorized ? projects : projects.filter((project) => project.published);
    return NextResponse.json({ projects: visibleProjects, preview: Boolean(previewAuthorized) }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Project content is temporarily unavailable." }, { status: 500 });
  }
}
