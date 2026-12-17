import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readPublishedVisualStudioPage } from "@/lib/visual-studio-publishing";
import { readVisualStudio } from "@/lib/visual-studio-store";
import { readProjects } from "@/lib/project-store";
import { readSiteContent } from "@/lib/site-content-store";
import { readDraftProjects, readDraftSiteContent } from "@/lib/draft-content-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return NextResponse.json({ error: "Invalid page." }, { status: 400 });
  const previewRequested = request.nextUrl.searchParams.get("preview") === "1";
  const cookieStore = await cookies();
  const preview = previewRequested && verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  if (previewRequested && !preview) return NextResponse.json({ error: "Admin preview access is required." }, { status: 401 });
  try {
    const page = preview ? (await readVisualStudio()).pages.find(item => item.slug === slug) ?? null : await readPublishedVisualStudioPage(slug);
    if (!page) return NextResponse.json({ page: null }, { headers: { "Cache-Control": "private, no-store" } });
    const [projects, content] = await Promise.all([preview ? readDraftProjects() : readProjects(), preview ? readDraftSiteContent() : readSiteContent()]);
    return NextResponse.json({ page, projects: projects.filter(project => preview || project.published), services: content.services.filter(service => preview || service.published), profile: content.profile, contact: content.contact, preview: Boolean(preview) }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Visual Studio content is temporarily unavailable." }, { status: 500 });
  }
}
