import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PROJECTS } from "./project-defaults";
import type { ProjectContent, ProjectMedia } from "./project-types";

const STORE_DIRECTORY = path.join(process.cwd(), "data");
const STORE_FILE = path.join(STORE_DIRECTORY, "projects.json");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, field: string, maxLength: number) {
  if (typeof value !== "string") throw new Error(`${field} must be text.`);
  const cleaned = value.trim();
  if (!cleaned || cleaned.length > maxLength) {
    throw new Error(`${field} is required and must be ${maxLength} characters or fewer.`);
  }
  return cleaned;
}

function optionalText(value: unknown, field: string, maxLength: number) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new Error(`${field} must be text.`);
  const cleaned = value.trim();
  if (cleaned.length > maxLength) throw new Error(`${field} must be ${maxLength} characters or fewer.`);
  return cleaned;
}

function stringArray(value: unknown, field: string, maxItems: number, maxLength: number) {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new Error(`${field} must be a list of up to ${maxItems} items.`);
  }
  return value.map((item, index) => text(item, `${field} item ${index + 1}`, maxLength));
}

function safeHttpUrl(value: unknown, field: string, optional = false) {
  if (optional && (value === "" || value === null || value === undefined)) return "";
  const cleaned = text(value, field, 2048);
  let url: URL;
  try {
    url = new URL(cleaned);
  } catch {
    throw new Error(`${field} must be a full https:// or http:// URL.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${field} must use http or https.`);
  }
  return url.toString();
}

function safeLocalAsset(value: unknown, field: string) {
  const cleaned = text(value, field, 1024);
  if (
    !cleaned.startsWith("/assets/") &&
    !cleaned.startsWith("/uploads/")
  ) {
    throw new Error(`${field} must start with /assets/ or /uploads/.`);
  }
  if (cleaned.includes("..") || cleaned.includes("\\")) {
    throw new Error(`${field} contains an invalid path.`);
  }
  return cleaned;
}

export function validateProjects(input: unknown): ProjectContent[] {
  if (!Array.isArray(input) || input.length < 3 || input.length > 60) {
    throw new Error("The portfolio must contain between 3 and 60 projects.");
  }

  const projects = input.map((entry, index): ProjectContent => {
    if (!isRecord(entry)) throw new Error(`Project ${index + 1} is invalid.`);

    const id = text(entry.id, `Project ${index + 1} ID`, 64);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      throw new Error(`Project ID "${id}" must use lowercase letters, numbers and hyphens.`);
    }

    const linksInput = entry.links ?? [];
    if (!Array.isArray(linksInput) || linksInput.length > 8) {
      throw new Error(`${id}: links must contain at most 8 entries.`);
    }
    const links = linksInput.flatMap((link, linkIndex) => {
      if (!isRecord(link)) throw new Error(`${id}: link ${linkIndex + 1} is invalid.`);
      const hrefValue = typeof link.href === "string" ? link.href.trim() : "";
      if (!hrefValue && entry.published === false) return [];
      return [{
        label: text(link.label, `${id} link label`, 50),
        href: safeHttpUrl(hrefValue, `${id} link URL`),
        ...(link.demo === true ? { demo: true } : {}),
      }];
    });

    if (links.length === 0 && !(typeof entry.github === "string" && entry.github.trim()) && entry.published !== false) {
      throw new Error(`${id}: add at least one project link or project URL before publishing.`);
    }

    const images = stringArray(entry.images ?? [], `${id} images`, 20, 1024)
      .map((image) => safeLocalAsset(image, `${id} image`));
    const imageAlts = stringArray(entry.imageAlts ?? [], `${id} image descriptions`, 20, 240);
    let media: ProjectMedia[] | undefined;
    if (entry.media !== undefined) {
      if (!Array.isArray(entry.media) || entry.media.length > 20) {
        throw new Error(`${id}: media must contain at most 20 items.`);
      }
      media = entry.media.map((item, mediaIndex): ProjectMedia => {
        if (!isRecord(item)) throw new Error(`${id}: media item ${mediaIndex + 1} is invalid.`);
        const type = item.type;
        if (type !== "image" && type !== "video") {
          throw new Error(`${id}: media item ${mediaIndex + 1} must be an image or video.`);
        }
        const src = safeLocalAsset(item.src, `${id} media source`);
        const extension = src.split("?")[0].toLowerCase().split(".").pop() ?? "";
        const imageExtensions = ["jpg", "jpeg", "png", "webp", "avif", "gif", "svg"];
        const videoExtensions = ["mp4", "webm"];
        if (type === "image" && !imageExtensions.includes(extension)) {
          throw new Error(`${id}: image media must use JPG, PNG, WebP, AVIF or GIF.`);
        }
        if (type === "video" && !videoExtensions.includes(extension)) {
          throw new Error(`${id}: video media must use MP4 or WebM.`);
        }
        const poster = item.poster ? safeLocalAsset(item.poster, `${id} video poster`) : undefined;
        return {
          id: text(item.id, `${id} media ID`, 100),
          type,
          src,
          alt: typeof item.alt === "string" ? item.alt.trim().slice(0, 240) : "",
          ...(poster ? { poster } : {}),
        };
      });
      const mediaIds = new Set(media.map((item) => item.id));
      if (mediaIds.size !== media.length) throw new Error(`${id}: media IDs must be unique.`);
    }
    const proofPoints = stringArray(entry.proofPoints ?? [], `${id} highlights`, 8, 180);
    const tags = stringArray(entry.tags ?? [], `${id} tags`, 12, 40);
    const pipeline = stringArray(entry.pipeline ?? [], `${id} process labels`, 8, 32);

    if (typeof entry.featured !== "boolean" || typeof entry.published !== "boolean") {
      throw new Error(`${id}: featured and published must be selected.`);
    }
    if (entry.published === true) {
      text(entry.subtitle, `${id} subtitle`, 120);
      text(entry.description, `${id} description`, 1600);
      text(entry.tech, `${id} technology stack`, 240);
      text(entry.metric, `${id} short project summary`, 180);
    }

    return {
      id,
      title: text(entry.title, `${id} title`, 90),
      subtitle: optionalText(entry.subtitle, `${id} subtitle`, 120) || (entry.published === false ? "Project category" : text(entry.subtitle, `${id} subtitle`, 120)),
      description: optionalText(entry.description, `${id} description`, 1600),
      proofPoints,
      tech: optionalText(entry.tech, `${id} technology stack`, 240),
      tags,
      github: safeHttpUrl(entry.github, `${id} project URL`, true),
      links,
      images,
      imageAlts,
      ...(media !== undefined ? { media } : {}),
      metric: optionalText(entry.metric, `${id} short project summary`, 180),
      pipeline,
      clientName: optionalText(entry.clientName, `${id} client name`, 120),
      projectYear: optionalText(entry.projectYear, `${id} project year`, 30),
      duration: optionalText(entry.duration, `${id} duration`, 60),
      myRole: optionalText(entry.myRole, `${id} role`, 120),
      industry: optionalText(entry.industry, `${id} industry`, 100),
      scope: optionalText(entry.scope, `${id} scope`, 240),
      challenge: optionalText(entry.challenge, `${id} challenge`, 1200),
      approach: optionalText(entry.approach, `${id} approach`, 1200),
      outcome: optionalText(entry.outcome, `${id} outcome`, 1200),
      layoutPreset: (entry.layoutPreset === "editorial" || entry.layoutPreset === "visual-first" || entry.layoutPreset === "case-study" ? entry.layoutPreset : "standard"),
      featured: entry.featured,
      published: entry.published,
    };
  });

  const ids = new Set(projects.map((project) => project.id));
  if (ids.size !== projects.length) throw new Error("Every project must have a unique ID.");

  const featured = projects.filter((project) => project.featured);
  if (featured.length !== 3) {
    throw new Error("Exactly 3 projects must be featured because the cinematic project deck is designed for 3 featured projects.");
  }
  if (featured.some((project) => !project.published)) {
    throw new Error("All 3 featured projects must remain published.");
  }

  return projects;
}

export async function readProjects(): Promise<ProjectContent[]> {
  await mkdir(STORE_DIRECTORY, { recursive: true });

  try {
    const raw = await readFile(STORE_FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return validateProjects(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeFile(STORE_FILE, `${JSON.stringify(DEFAULT_PROJECTS, null, 2)}\n`, "utf8");
    return DEFAULT_PROJECTS;
  }
}

export async function writeProjects(input: unknown): Promise<ProjectContent[]> {
  const projects = validateProjects(input);
  await mkdir(STORE_DIRECTORY, { recursive: true });
  await writeFile(STORE_FILE, `${JSON.stringify(projects, null, 2)}\n`, "utf8");
  return projects;
}
