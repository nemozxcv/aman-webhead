import { randomUUID } from "node:crypto";
import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readProjects } from "@/lib/project-store";
import { readDraftProjects } from "@/lib/draft-content-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEDIA_DIRECTORY = path.join(process.cwd(), "public", "uploads", "projects");
const IMAGE_LIMIT = 20 * 1024 * 1024;
const VIDEO_LIMIT = 100 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};
const VIDEO_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function isAuthorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

function classifyExtension(extension: string) {
  const normalized = extension.toLowerCase();
  if (IMAGE_TYPES[normalized]) return { type: "image" as const, mime: IMAGE_TYPES[normalized], max: IMAGE_LIMIT };
  if (VIDEO_TYPES[normalized]) return { type: "video" as const, mime: VIDEO_TYPES[normalized], max: VIDEO_LIMIT };
  return null;
}

function safeName(value: string) {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "portfolio-media";
}

function detectMediaMime(bytes: Buffer): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length >= 6 && (bytes.subarray(0, 6).toString("ascii") === "GIF87a" || bytes.subarray(0, 6).toString("ascii") === "GIF89a")) return "image/gif";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp") {
    const brand = bytes.toString("ascii", 8, 12);
    if (["avif", "avis"].includes(brand)) return "image/avif";
    return "video/mp4";
  }
  if (bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "video/webm";
  return null;
}

function publicUrl(filename: string) {
  return `/uploads/projects/${filename}`;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }

  try {
    await mkdir(MEDIA_DIRECTORY, { recursive: true });
    const entries = await readdir(MEDIA_DIRECTORY, { withFileTypes: true });
    const assets = await Promise.all(entries.filter((entry) => entry.isFile()).map(async (entry) => {
      const extension = path.extname(entry.name).toLowerCase();
      const kind = classifyExtension(extension);
      if (!kind) return null;
      const details = await stat(path.join(MEDIA_DIRECTORY, entry.name));
      return {
        id: entry.name,
        name: entry.name,
        url: publicUrl(entry.name),
        type: kind.type,
        mime: kind.mime,
        size: details.size,
        modifiedAt: details.mtime.toISOString(),
      };
    }));
    return NextResponse.json({ assets: assets.filter(Boolean) }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ error: "Could not read the media library." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function" || typeof file.name !== "string") {
      return NextResponse.json({ error: "Choose an image or video file to upload." }, { status: 400 });
    }

    const extension = path.extname(file.name).toLowerCase();
    const kind = classifyExtension(extension);
    if (!kind) {
      return NextResponse.json({ error: "Supported formats: JPG, PNG, WebP, AVIF, GIF, MP4 and WebM." }, { status: 415 });
    }
    if (file.size <= 0 || file.size > kind.max) {
      const limit = kind.type === "image" ? "20 MB" : "100 MB";
      return NextResponse.json({ error: `${kind.type === "image" ? "Images" : "Videos"} must be smaller than ${limit}.` }, { status: 413 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectMediaMime(bytes);
    if (!detectedMime || detectedMime !== kind.mime) {
      return NextResponse.json({ error: "The uploaded file contents do not match a supported image or video format." }, { status: 415 });
    }
    if (file.type && file.type !== kind.mime && !(extension === ".jpg" && file.type === "image/pjpeg")) {
      return NextResponse.json({ error: "The file extension and browser media type do not match." }, { status: 415 });
    }

    const stem = safeName(path.basename(file.name, extension));
    const filename = `${randomUUID().slice(0, 8)}-${stem}${extension}`;
    await mkdir(MEDIA_DIRECTORY, { recursive: true });
    await writeFile(path.join(MEDIA_DIRECTORY, filename), bytes, { flag: "wx" });

    return NextResponse.json({
      uploaded: true,
      asset: { id: filename, name: filename, url: publicUrl(filename), type: kind.type, mime: kind.mime, size: bytes.byteLength, modifiedAt: new Date().toISOString() },
    }, { status: 201, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }

  try {
    const body = await request.json() as { url?: unknown };
    if (typeof body.url !== "string" || !body.url.startsWith("/uploads/projects/")) {
      return NextResponse.json({ error: "Choose a valid uploaded media file." }, { status: 400 });
    }
    const filename = body.url.slice("/uploads/projects/".length);
    if (!filename || filename !== path.basename(filename) || filename.includes("..")) {
      return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
    }

    const [publishedProjects, draftProjects] = await Promise.all([readProjects(), readDraftProjects()]);
    const inUse = [...publishedProjects, ...draftProjects].some((project) =>
      project.images.includes(body.url as string) ||
      (project.media ?? []).some((item) => item.src === body.url || item.poster === body.url),
    );
    if (inUse) {
      return NextResponse.json({ error: "This file is used in a project gallery. Remove it from that gallery before deleting it." }, { status: 409 });
    }

    const target = path.join(MEDIA_DIRECTORY, filename);
    const resolved = path.resolve(target);
    if (!resolved.startsWith(`${path.resolve(MEDIA_DIRECTORY)}${path.sep}`)) {
      return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
    }
    await unlink(target);
    return NextResponse.json({ deleted: true, url: body.url });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return NextResponse.json({ error: "The media file no longer exists." }, { status: 404 });
    const message = error instanceof Error ? error.message : "Could not delete media.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
