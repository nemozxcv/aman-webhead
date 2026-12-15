import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { readProjects, writeProjects, validateProjects } from "./project-store";
import { readSiteContent, writeSiteContent, validateSiteContent } from "./site-content-store";
import { readSiteSettings, writeSiteSettings, validateSiteSettings } from "./site-settings-store";
import type { ProjectContent } from "./project-types";
import type { SiteContent } from "./site-content-types";
import type { SiteSettings } from "./site-settings-types";

const DRAFT_DIRECTORY = path.join(process.cwd(), "data", "drafts");
let writeQueue: Promise<unknown> = Promise.resolve();

function withDraftWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(operation, operation);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}

const DRAFT_FILES = {
  projects: path.join(DRAFT_DIRECTORY, "projects.json"),
  siteContent: path.join(DRAFT_DIRECTORY, "site-content.json"),
  siteSettings: path.join(DRAFT_DIRECTORY, "site-settings.json"),
} as const;

async function ensureDraftDirectory() {
  await mkdir(DRAFT_DIRECTORY, { recursive: true });
}

async function writeJsonAtomically(file: string, value: unknown) {
  await ensureDraftDirectory();
  const temporary = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporary, file);
}

async function readDraftOrInitialize<T>(file: string, readPublished: () => Promise<T>, validate: (value: unknown) => T): Promise<T> {
  await ensureDraftDirectory();
  try {
    return validate(JSON.parse(await readFile(file, "utf8")) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const published = await readPublished();
  await writeJsonAtomically(file, published);
  return published;
}

export function readDraftProjects(): Promise<ProjectContent[]> {
  return readDraftOrInitialize(DRAFT_FILES.projects, readProjects, validateProjects);
}

export async function writeDraftProjects(input: unknown): Promise<ProjectContent[]> {
  return withDraftWriteLock(async () => {
    const value = validateProjects(input);
    await writeJsonAtomically(DRAFT_FILES.projects, value);
    return value;
  });
}

export function readDraftSiteContent(): Promise<SiteContent> {
  return readDraftOrInitialize(DRAFT_FILES.siteContent, readSiteContent, validateSiteContent);
}

export async function writeDraftSiteContent(input: unknown): Promise<SiteContent> {
  return withDraftWriteLock(async () => {
    const value = validateSiteContent(input);
    await writeJsonAtomically(DRAFT_FILES.siteContent, value);
    return value;
  });
}

export function readDraftSiteSettings(): Promise<SiteSettings> {
  return readDraftOrInitialize(DRAFT_FILES.siteSettings, readSiteSettings, validateSiteSettings);
}

export async function writeDraftSiteSettings(input: unknown): Promise<SiteSettings> {
  return withDraftWriteLock(async () => {
    const value = validateSiteSettings(input);
    await writeJsonAtomically(DRAFT_FILES.siteSettings, value);
    return value;
  });
}

function sameJson(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export interface DraftWorkflowStatus {
  hasUnpublishedChanges: boolean;
  changedSections: string[];
  projects: { total: number; unpublished: number; changed: boolean };
  profile: { changed: boolean };
  settings: { changed: boolean };
}

export async function getDraftWorkflowStatus(): Promise<DraftWorkflowStatus> {
  const [draftProjects, publishedProjects, draftProfile, publishedProfile, draftSettings, publishedSettings] = await Promise.all([
    readDraftProjects(), readProjects(), readDraftSiteContent(), readSiteContent(), readDraftSiteSettings(), readSiteSettings(),
  ]);
  const projectsChanged = !sameJson(draftProjects, publishedProjects);
  const profileChanged = !sameJson(draftProfile, publishedProfile);
  const settingsChanged = !sameJson(draftSettings, publishedSettings);
  const changedSections = [
    ...(projectsChanged ? ["Projects"] : []),
    ...(profileChanged ? ["Profile, experience & service pages"] : []),
    ...(settingsChanged ? ["Website settings & SEO"] : []),
  ];
  return {
    hasUnpublishedChanges: changedSections.length > 0,
    changedSections,
    projects: {
      total: draftProjects.length,
      unpublished: draftProjects.filter((project) => !project.published).length,
      changed: projectsChanged,
    },
    profile: { changed: profileChanged },
    settings: { changed: settingsChanged },
  };
}

async function resetDraftFilesToPublished(): Promise<void> {
  const [projects, content, settings] = await Promise.all([readProjects(), readSiteContent(), readSiteSettings()]);
  await Promise.all([
    writeJsonAtomically(DRAFT_FILES.projects, projects),
    writeJsonAtomically(DRAFT_FILES.siteContent, content),
    writeJsonAtomically(DRAFT_FILES.siteSettings, settings),
  ]);
}

export async function resetDraftsToPublished(): Promise<void> {
  return withDraftWriteLock(resetDraftFilesToPublished);
}

export async function publishAllDrafts(): Promise<{ projects: number; unpublishedProjects: number }> {
  return withDraftWriteLock(async () => {
  const [draftProjects, draftContent, draftSettings] = await Promise.all([
    readDraftProjects(), readDraftSiteContent(), readDraftSiteSettings(),
  ]);
  // Validate all payloads before touching any published file.
  const validatedProjects = validateProjects(draftProjects);
  const validatedContent = validateSiteContent(draftContent);
  const validatedSettings = validateSiteSettings(draftSettings);
  const [previousProjects, previousContent, previousSettings] = await Promise.all([
    readProjects(), readSiteContent(), readSiteSettings(),
  ]);

  try {
    await writeProjects(validatedProjects);
    await writeSiteContent(validatedContent);
    await writeSiteSettings(validatedSettings);
    await resetDraftFilesToPublished();
  } catch (error) {
    // Best-effort rollback prevents a partially published set if one write fails.
    await Promise.allSettled([
      writeProjects(previousProjects),
      writeSiteContent(previousContent),
      writeSiteSettings(previousSettings),
    ]);
    await Promise.allSettled([
      writeJsonAtomically(DRAFT_FILES.projects, draftProjects),
      writeJsonAtomically(DRAFT_FILES.siteContent, draftContent),
      writeJsonAtomically(DRAFT_FILES.siteSettings, draftSettings),
    ]);
    throw error;
  }

  return {
    projects: validatedProjects.length,
    unpublishedProjects: validatedProjects.filter((project) => !project.published).length,
  };
  });
}
