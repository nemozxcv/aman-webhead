import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const BACKUP_DIRECTORY = path.join(DATA_DIRECTORY, "backups");
const CONTENT_FILES = ["projects.json", "site-content.json", "site-settings.json"] as const;
const MAX_BACKUPS = 30;
const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024;

export type ContentFileName = (typeof CONTENT_FILES)[number];
export interface ContentBackup {
  id: string;
  createdAt: string;
  label: string;
  files: Partial<Record<ContentFileName, unknown>>;
}
export interface ContentBackupSummary {
  id: string;
  createdAt: string;
  label: string;
  files: ContentFileName[];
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

async function ensureBackupDirectory() {
  await mkdir(BACKUP_DIRECTORY, { recursive: true });
}

async function readCurrentFiles(): Promise<Partial<Record<ContentFileName, unknown>>> {
  const files: Partial<Record<ContentFileName, unknown>> = {};
  for (const filename of CONTENT_FILES) {
    try {
      const fullPath = path.join(DATA_DIRECTORY, filename);
      const raw = await readFile(fullPath, "utf8");
      if (Buffer.byteLength(raw, "utf8") > MAX_BACKUP_FILE_BYTES) {
        throw new Error(`${filename} is too large to include in a content backup.`);
      }
      files[filename] = JSON.parse(raw) as unknown;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      throw error;
    }
  }
  return files;
}

async function pruneOldBackups() {
  const entries = (await readdir(BACKUP_DIRECTORY))
    .filter((entry) => /^\d{8}T\d{6}Z-[a-f0-9]{8}\.json$/.test(entry))
    .sort()
    .reverse();
  for (const entry of entries.slice(MAX_BACKUPS)) {
    await unlink(path.join(BACKUP_DIRECTORY, entry)).catch(() => undefined);
  }
}

export async function createContentBackup(label = "Manual backup"): Promise<ContentBackupSummary> {
  await ensureBackupDirectory();
  const files = await readCurrentFiles();
  const includedFiles = CONTENT_FILES.filter((filename) => Object.prototype.hasOwnProperty.call(files, filename));
  if (includedFiles.length === 0) {
    throw new Error("There is no saved CMS content to back up yet. Open the Projects, Profile and Settings pages first.");
  }

  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const id = `${timestamp}-${randomBytes(4).toString("hex")}`;
  const backup: ContentBackup = {
    id,
    createdAt: now.toISOString(),
    label: typeof label === "string" && label.trim() ? label.trim().slice(0, 100) : "Manual backup",
    files,
  };
  const destination = path.join(BACKUP_DIRECTORY, `${id}.json`);
  const temporary = `${destination}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(backup, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
  await rename(temporary, destination);
  await pruneOldBackups();

  return { id, createdAt: backup.createdAt, label: backup.label, files: includedFiles };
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
  return {
    id,
    createdAt: parsed.createdAt,
    label: typeof parsed.label === "string" ? parsed.label.slice(0, 100) : "Content backup",
    files,
  };
}
