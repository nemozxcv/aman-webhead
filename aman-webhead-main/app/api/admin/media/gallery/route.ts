import { access } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readDraftProjects, writeDraftProjects } from "@/lib/draft-content-store";
import type { ProjectContent, ProjectMedia } from "@/lib/project-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

function legacyGallery(project: ProjectContent): ProjectMedia[] {
  if (project.media !== undefined) return project.media;
  return project.images.map((src, index) => ({
    id: `legacy-${project.id}-${index}`,
    type: "image" as const,
    src,
    alt: project.imageAlts[index] ?? project.title,
  }));
}

function cleanUploadedMedia(input: unknown): ProjectMedia[] {
  if (!Array.isArray(input) || input.length > 20) throw new Error("A project gallery can contain up to 20 media items.");
  return input.map((entry, index) => {
    if (!entry || typeof entry !== "object") throw new Error(`Media item ${index + 1} is invalid.`);
    const item = entry as Record<string, unknown>;
    if (item.type !== "image" && item.type !== "video") throw new Error(`Media item ${index + 1} has an invalid type.`);
    if (typeof item.src !== "string") throw new Error(`Media item ${index + 1} is missing a source path.`);

    const isUploaded = item.src.startsWith("/uploads/projects/");
    const isBundledAsset = item.src.startsWith("/assets/") && item.type === "image";
    if (!isUploaded && !isBundledAsset) throw new Error(`Media item ${index + 1} has an unsupported source path.`);

    const filename = item.src.slice(isUploaded ? "/uploads/projects/".length : "/assets/".length);
    if (!filename || filename.includes("..") || filename.includes("\\") || (isUploaded && filename !== path.basename(filename))) {
      throw new Error(`Media item ${index + 1} has an invalid path.`);
    }
    const extension = path.extname(filename).toLowerCase();
    const allowed = item.type === "video" ? [".mp4", ".webm"] : [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg"];
    if (!allowed.includes(extension)) throw new Error(`Media item ${index + 1} extension does not match its media type.`);
    if (item.type === "video" && !isUploaded) throw new Error("Videos must be uploaded to the Media Library first.");

    let poster: string | undefined;
    if (item.poster !== undefined && item.poster !== "") {
      if (item.type !== "video" || typeof item.poster !== "string" || !item.poster.startsWith("/uploads/projects/")) {
        throw new Error(`Media item ${index + 1} has an invalid video poster.`);
      }
      const posterName = item.poster.slice("/uploads/projects/".length);
      const posterExtension = path.extname(posterName).toLowerCase();
      if (!posterName || posterName !== path.basename(posterName) || posterName.includes("..") || posterName.includes("\\") || ![".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"].includes(posterExtension)) {
        throw new Error(`Media item ${index + 1} poster must be an uploaded image.`);
      }
      poster = item.poster;
    }

    return {
      id: typeof item.id === "string" && item.id.trim() ? item.id.slice(0, 100) : filename,
      type: item.type,
      src: item.src,
      alt: typeof item.alt === "string" ? item.alt.trim().slice(0, 240) : "",
      ...(poster ? { poster } : {}),
    };
  });
}

async function ensureUploadedFiles(media: ProjectMedia[]) {
  const publicRoot = path.join(process.cwd(), "public");
  for (const item of media) {
    const relative = item.src.replace(/^\//, "");
    await access(path.join(publicRoot, relative));
    if (item.poster) await access(path.join(publicRoot, item.poster.replace(/^\//, "")));
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    const body = await request.json() as { projectId?: unknown; items?: unknown };
    if (typeof body.projectId !== "string") return NextResponse.json({ error: "Choose a project first." }, { status: 400 });
    const incoming = cleanUploadedMedia(body.items);
    await ensureUploadedFiles(incoming);
    const projects = await readDraftProjects();
    const index = projects.findIndex((project) => project.id === body.projectId);
    if (index < 0) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    const current = legacyGallery(projects[index]);
    const existing = new Set(current.map((item) => item.src));
    const additions = incoming.filter((item) => !existing.has(item.src)).map((item) => ({ ...item, id: `${Date.now().toString(36)}-${item.id}` }));
    const combined = [...current, ...additions];
    if (combined.length > 20) return NextResponse.json({ error: "This project gallery has a 20-item limit. Remove media before adding more." }, { status: 400 });
    const next = projects.map((project, projectIndex) => projectIndex === index ? { ...project, images: [], imageAlts: [], media: combined } : project);
    const saved = await writeDraftProjects(next);
    return NextResponse.json({ saved: true, storage: "draft", projects: saved, media: combined }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add media to the project.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    const body = await request.json() as { projectId?: unknown; media?: unknown };
    if (typeof body.projectId !== "string") return NextResponse.json({ error: "Choose a project first." }, { status: 400 });
    const media = cleanUploadedMedia(body.media);
    await ensureUploadedFiles(media);
    const projects = await readDraftProjects();
    if (!projects.some((project) => project.id === body.projectId)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const saved = await writeDraftProjects(projects.map((project) => project.id === body.projectId ? { ...project, images: [], imageAlts: [], media } : project));
    return NextResponse.json({ saved: true, storage: "draft", projects: saved, media }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the project gallery.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    const body = await request.json() as { projectId?: unknown; src?: unknown };
    if (typeof body.projectId !== "string" || typeof body.src !== "string") return NextResponse.json({ error: "Project and media are required." }, { status: 400 });
    const projects = await readDraftProjects();
    if (!projects.some((project) => project.id === body.projectId)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const currentProject = projects.find((project) => project.id === body.projectId)!;
    const current = legacyGallery(currentProject);
    const media = current.filter((item) => item.src !== body.src);
    if (media.length === current.length) return NextResponse.json({ error: "That media item is not in this project gallery." }, { status: 404 });
    const saved = await writeDraftProjects(projects.map((project) => project.id === body.projectId ? { ...project, images: [], imageAlts: [], media } : project));
    return NextResponse.json({ saved: true, storage: "draft", projects: saved, media }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove media from the project.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
