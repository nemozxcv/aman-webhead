import { copyFile, mkdir, readFile, readdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const BACKUP_DIRECTORY = path.join(DATA_DIRECTORY, "backups");
const MEDIA_DIRECTORY = path.join(process.cwd(), "public", "uploads", "projects");
const CONTENT_FILES = [
  "projects.json",
  "site-content.json",
  "site-settings.json",
  "draft-projects.json",
  "draft-site-content.json",
  "draft-site-settings.json",
] as const;
const MAX_BACKUPS = 20;
const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024;
const MAX_MEDIA_BACKUP_BYTES = 500 * 1024 * 1024;
const MAX_MEDIA_FILE_BYTES = 100 * 1024 * 1024;

export type ContentFileName = (typeof CONTENT_FILES)[number];
export interface ContentBackup {
  id: string;
  createdAt: string;
  label: string;
  files: Partial<Record<ContentFileName, unknown>>;
  mediaFiles?: string[];
}
export interface ContentBackupSummary {
  id: string;
  createdAt: string;
  label: string;
  files: ContentFileName[];
  mediaCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeBackupId(value: unknown): string {
  if (typeof value !== "string" || !/^\d{8}T\d{6}Z-[a-f0-9]{8}$/.test(value)) {
    throw new Error("The selected backup ID is invalid.");
  }
  return value;
}

function safeMediaFilename(value: unknown): string {
  if (typeof value !== "string" || !value || value !== path.basename(value) || value.includes("..") || value.includes("\\") || value.includes("/")) {
    throw new Error("A backup contains an invalid media filename.");
  }
  return value;
}

async function ensureBackupDirectory() {
  await mkdir(BACKUP_DIRECTORY, { recursive: true });
}

async function readCurrentFiles(): Promise<Partial<Record<ContentFileName, unknown>>> {
  const files: Partial<Record<ContentFileName, unknown>> = {};
  for (const filename of CONTENT_FILES) {
    try {
      const fullPath = filename.startsWith("draft-")
        ? path.join(DATA_DIRECTORY, "drafts", filename.replace(/^draft-/, ""))
        : path.join(DATA_DIRECTORY, filename);
      const raw = await readFile(fullPath, "utf8");
      if (Buffer.byteLength(raw, "utf8") > MAX_BACKUP_FILE_BYTES) {
        throw new Error(`${filename} is too large to include in a content backup.`);
      }
      files[filename] = JSON.parse(raw) as unknown;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return files;
}

async function copyMediaIntoBackup(id: string): Promise<string[]> {
  await mkdir(MEDIA_DIRECTORY, { recursive: true });
  const entries = await readdir(MEDIA_DIRECTORY, { withFileTypes: true });
  const mediaEntries = entries.filter((entry) => entry.isFile());
  let totalBytes = 0;
  const names: string[] = [];
  const destinationDirectory = path.join(BACKUP_DIRECTORY, `${id}-media`);
  await mkdir(destinationDirectory, { recursive: true });
  try {
    for (const entry of mediaEntries) {
      const filename = safeMediaFilename(entry.name);
      const source = path.join(MEDIA_DIRECTORY, filename);
      const details = await stat(source);
      if (details.size > MAX_MEDIA_FILE_BYTES) throw new Error(`${filename} exceeds the media backup file limit.`);
      totalBytes += details.size;
      if (totalBytes > MAX_MEDIA_BACKUP_BYTES) throw new Error("The media library exceeds the 500 MB backup limit. Remove unused large files or back up content without media.");
      await copyFile(source, path.join(destinationDirectory, filename));
      names.push(filename);
    }
    return names;
  } catch (error) {
    const copied = await readdir(destinationDirectory).catch(() => []);
    await Promise.all(copied.map((filename) => unlink(path.join(destinationDirectory, filename)).catch(() => undefined)));
    throw error;
  }
}

async function pruneOldBackups() {
  const entries = (await readdir(BACKUP_DIRECTORY))
    .filter((entry) => /^\d{8}T\d{6}Z-[a-f0-9]{8}\.json$/.test(entry))
    .sort()
    .reverse();
  for (const entry of entries.slice(MAX_BACKUPS)) {
    const id = entry.slice(0, -5);
    await unlink(path.join(BACKUP_DIRECTORY, entry)).catch(() => undefined);
    const mediaDirectory = path.join(BACKUP_DIRECTORY, `${id}-media`);
    const media = await readdir(mediaDirectory).catch(() => []);
    await Promise.all(media.map((filename) => unlink(path.join(mediaDirectory, filename)).catch(() => undefined)));
    const { rmdir } = await import("node:fs/promises");
    await rmdir(mediaDirectory).catch(() => undefined);
  }
}

export async function createContentBackup(label = "Manual backup", options: { includeMedia?: boolean } = {}): Promise<ContentBackupSummary> {
  await ensureBackupDirectory();
  const files = await readCurrentFiles();
  const includedFiles = CONTENT_FILES.filter((filename) => Object.prototype.hasOwnProperty.call(files, filename));
  if (includedFiles.length === 0) {
    throw new Error("There is no saved CMS content to back up yet. Open the Projects, Profile and Settings pages first.");
  }

  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const id = `${timestamp}-${randomBytes(4).toString("hex")}`;
  const includeMedia = options.includeMedia === true;
  let mediaFiles: string[] = [];
  if (includeMedia) mediaFiles = await copyMediaIntoBackup(id);

  const backup: ContentBackup = {
    id,
    createdAt: now.toISOString(),
    label: typeof label === "string" && label.trim() ? label.trim().slice(0, 100) : "Manual backup",
    files,
    ...(includeMedia ? { mediaFiles } : {}),
  };
  const destination = path.join(BACKUP_DIRECTORY, `${id}.json`);
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(backup, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
    await rename(temporary, destination);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
  await pruneOldBackups();

  return { id, createdAt: backup.createdAt, label: backup.label, files: includedFiles, mediaCount: mediaFiles.length };
}

export async function listContentBackups(): Promise<ContentBackupSummary[]> {
  await ensureBackupDirectory();
  const entries = (await readdir(BACKUP_DIRECTORY))
    .filter((entry) => /^\d{8}T\d{6}Z-[a-f0-9]{8}\.json$/.test(entry))
    .sort()
    .reverse();
  const summaries: ContentBackupSummary[] = [];
  for (const entry of entries) {
    try {
      const backup = JSON.parse(await readFile(path.join(BACKUP_DIRECTORY, entry), "utf8")) as unknown;
      if (!isRecord(backup) || !isRecord(backup.files) || typeof backup.createdAt !== "string") continue;
      const files = CONTENT_FILES.filter((filename) => Object.prototype.hasOwnProperty.call(backup.files, filename));
      summaries.push({
        id: entry.slice(0, -5),
        createdAt: backup.createdAt,
        label: typeof backup.label === "string" ? backup.label.slice(0, 100) : "Content backup",
        files,
        mediaCount: Array.isArray(backup.mediaFiles) ? backup.mediaFiles.length : 0,
      });
    } catch {
      // Ignore malformed backup files and keep the rest of the list usable.
    }
  }
  return summaries;
}

export async function readContentBackup(idInput: unknown): Promise<ContentBackup> {
  await ensureBackupDirectory();
  const id = safeBackupId(idInput);
  const fullPath = path.join(BACKUP_DIRECTORY, `${id}.json`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(fullPath, "utf8")) as unknown;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Error("That backup no longer exists.");
    throw new Error("The selected backup could not be read.");
  }
  if (!isRecord(parsed) || parsed.id !== id || !isRecord(parsed.files) || typeof parsed.createdAt !== "string") {
    throw new Error("The selected backup is damaged or has an unsupported format.");
  }
  const files: Partial<Record<ContentFileName, unknown>> = {};
  for (const filename of CONTENT_FILES) {
    if (Object.prototype.hasOwnProperty.call(parsed.files, filename)) files[filename] = parsed.files[filename];
  }
  const mediaFiles = Array.isArray(parsed.mediaFiles) ? parsed.mediaFiles.map(safeMediaFilename) : undefined;
  return {
    id,
    createdAt: parsed.createdAt,
    label: typeof parsed.label === "string" ? parsed.label.slice(0, 100) : "Content backup",
    files,
    ...(mediaFiles ? { mediaFiles } : {}),
  };
}

export async function restoreBackupMedia(backup: ContentBackup): Promise<number> {
  if (!backup.mediaFiles?.length) return 0;
  const sourceDirectory = path.join(BACKUP_DIRECTORY, `${backup.id}-media`);
  await mkdir(MEDIA_DIRECTORY, { recursive: true });
  let restored = 0;
  for (const filename of backup.mediaFiles) {
    const safeName = safeMediaFilename(filename);
    const source = path.join(sourceDirectory, safeName);
    const destination = path.join(MEDIA_DIRECTORY, safeName);
    await copyFile(source, destination);
    restored += 1;
  }
  return restored;
}
