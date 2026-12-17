import { mkdir, readFile, rename, writeFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { readVisualStudio, validateVisualStudio } from "./visual-studio-store";
import type { VisualStudioDocument } from "./visual-studio-types";

const ROOT = path.join(process.cwd(), "data", "visual-studio");
const PUBLISHED = path.join(ROOT, "published.json");
const REVISIONS = path.join(ROOT, "revisions");
const DRAFT = path.join(process.cwd(), "data", "drafts", "visual-studio.json");

async function atomicJson(file: string, value: unknown) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${randomBytes(5).toString("hex")}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temp, file);
}

async function readPublished(): Promise<VisualStudioDocument> {
  try { return validateVisualStudio(JSON.parse(await readFile(PUBLISHED, "utf8"))); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const empty = validateVisualStudio({ version: 1, pages: [] });
    await atomicJson(PUBLISHED, empty);
    return empty;
  }
}

function revisionFile(pageId: string, revisionId: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(pageId) || !/^[a-zA-Z0-9_-]{1,80}$/.test(revisionId)) throw new Error("Invalid revision reference.");
  return path.join(REVISIONS, pageId, `${revisionId}.json`);
}

async function snapshot(pageId: string, document: VisualStudioDocument, reason: string) {
  const page = document.pages.find(item => item.id === pageId);
  if (!page) throw new Error("Page not found.");
  const revisionId = `${Date.now()}-${randomBytes(4).toString("hex")}`;
  await atomicJson(revisionFile(pageId, revisionId), { revisionId, page, reason: reason.slice(0, 100), createdAt: new Date().toISOString() });
  const folder = path.join(REVISIONS, pageId);
  const entries = (await readdir(folder)).filter(name => name.endsWith(".json")).sort().reverse();
  for (const stale of entries.slice(50)) {
    const { unlink } = await import("node:fs/promises");
    await unlink(path.join(folder, stale)).catch(() => undefined);
  }
  return revisionId;
}

export async function getVisualStudioPublishingStatus() {
  const [draft, published] = await Promise.all([readVisualStudio(), readPublished()]);
  const pages = await Promise.all(draft.pages.map(async page => {
    const live = published.pages.find(item => item.id === page.id);
    const comparable = (value: typeof page | null | undefined) => value ? { title: value.title, slug: value.slug, nodes: value.nodes } : null;
    const changed = JSON.stringify(comparable(page)) !== JSON.stringify(comparable(live));
    const folder = path.join(REVISIONS, page.id);
    let revisionCount = 0;
    try { revisionCount = (await readdir(folder)).filter(name => name.endsWith(".json")).length; } catch { /* no revisions yet */ }
    return { pageId: page.id, title: page.title, slug: page.slug, status: !live ? "draft" : changed ? "changes" : "published", updatedAt: page.updatedAt, publishedAt: live?.updatedAt ?? null, revisionCount };
  }));
  return { pages, hasUnpublishedChanges: pages.some(page => page.status !== "published") };
}

export async function publishVisualStudioPage(pageId: string) {
  const draft = await readVisualStudio();
  const page = draft.pages.find(item => item.id === pageId);
  if (!page) throw new Error("Page not found in Visual Studio drafts.");
  const published = await readPublished();
  const existing = published.pages.find(item => item.id === pageId);
  if (existing) await snapshot(pageId, published, "Before page update");
  const next: VisualStudioDocument = { version: 1, pages: [...published.pages.filter(item => item.id !== pageId), page] };
  await atomicJson(PUBLISHED, next);
  return { pageId, publishedAt: new Date().toISOString() };
}

export async function publishAllVisualStudioPages() {
  const draft = await readVisualStudio();
  const published = await readPublished();
  for (const page of published.pages) await snapshot(page.id, published, "Before publish all");
  const next = { version: 1 as const, pages: draft.pages };
  await atomicJson(PUBLISHED, next);
  return { publishedCount: next.pages.length };
}

export async function listVisualStudioRevisions(pageId: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(pageId)) throw new Error("Invalid page reference.");
  const folder = path.join(REVISIONS, pageId);
  let files: string[] = [];
  try { files = (await readdir(folder)).filter(name => name.endsWith(".json")).sort().reverse(); } catch { return []; }
  const rows = await Promise.all(files.map(async name => {
    try {
      const value = JSON.parse(await readFile(path.join(folder, name), "utf8")) as { revisionId: string; reason: string; createdAt: string; page: { title: string } };
      return { revisionId: value.revisionId, reason: value.reason, createdAt: value.createdAt, title: value.page.title };
    } catch { return null; }
  }));
  return rows.filter(Boolean);
}

export async function restoreVisualStudioRevision(pageId: string, revisionId: string) {
  const file = revisionFile(pageId, revisionId);
  const record = JSON.parse(await readFile(file, "utf8")) as { page: VisualStudioDocument["pages"][number] };
  const draft = await readVisualStudio();
  const current = draft.pages.find(page => page.id === pageId);
  if (!current) throw new Error("Draft page no longer exists.");
  await snapshot(pageId, draft, "Before restoring revision");
  const next = { ...draft, pages: draft.pages.map(page => page.id === pageId ? { ...record.page, updatedAt: new Date().toISOString() } : page) };
  await atomicJson(DRAFT, validateVisualStudio(next));
  return { restored: true, pageId };
}

export async function readPublishedVisualStudioPage(slug: string) {
  const published = await readPublished();
  return published.pages.find(page => page.slug === slug) ?? null;
}
