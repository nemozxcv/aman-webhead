import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { createContentBackup, readContentBackup, restoreBackupMedia } from "@/lib/content-backup-store";
import { validateProjects, writeProjects } from "@/lib/project-store";
import { validateSiteContent, writeSiteContent } from "@/lib/site-content-store";
import { validateSiteSettings, writeSiteSettings } from "@/lib/site-settings-store";
import { resetDraftsToPublished, writeDraftProjects, writeDraftSiteContent, writeDraftSiteSettings } from "@/lib/draft-content-store";
import { validateProjects as validateDraftProjects } from "@/lib/project-store";
import { validateSiteContent as validateDraftSiteContent } from "@/lib/site-content-store";
import { validateSiteSettings as validateDraftSiteSettings } from "@/lib/site-settings-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hasAllDraftFiles(files: Partial<Record<"draft-projects.json" | "draft-site-content.json" | "draft-site-settings.json", unknown>>): boolean {
  return Object.prototype.hasOwnProperty.call(files, "draft-projects.json")
    && Object.prototype.hasOwnProperty.call(files, "draft-site-content.json")
    && Object.prototype.hasOwnProperty.call(files, "draft-site-settings.json");
}

export async function POST(request: NextRequest) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Choose a valid backup to restore." }, { status: 400 }); }
  const id = typeof body === "object" && body !== null ? (body as { id?: unknown }).id : undefined;

  try {
    const backup = await readContentBackup(id);
    const required = ["projects.json", "site-content.json", "site-settings.json"] as const;
    const missing = required.filter((filename) => !Object.prototype.hasOwnProperty.call(backup.files, filename));
    if (missing.length) {
      return NextResponse.json({ error: `This backup is incomplete. Missing: ${missing.join(", ")}.` }, { status: 400 });
    }

    // Validate every restored payload before changing any current content.
    const projects = validateProjects(backup.files["projects.json"]);
    const content = validateSiteContent(backup.files["site-content.json"]);
    const settings = validateSiteSettings(backup.files["site-settings.json"]);

    const draftProjects = hasAllDraftFiles(backup.files) ? validateDraftProjects(backup.files["draft-projects.json"]) : null;
    const draftContent = hasAllDraftFiles(backup.files) ? validateDraftSiteContent(backup.files["draft-site-content.json"]) : null;
    const draftSettings = hasAllDraftFiles(backup.files) ? validateDraftSiteSettings(backup.files["draft-site-settings.json"]) : null;

    // Safety snapshot makes this restore reversible. Restore media first so a
    // missing/corrupt media snapshot cannot leave content half-restored.
    await createContentBackup(`Before restore: ${backup.label}`, { includeMedia: true });
    const restoredMedia = await restoreBackupMedia(backup);
    await writeProjects(projects);
    await writeSiteContent(content);
    await writeSiteSettings(settings);
    const hasDraftSnapshot = draftProjects !== null && draftContent !== null && draftSettings !== null;
    if (hasDraftSnapshot) {
      await writeDraftProjects(draftProjects);
      await writeDraftSiteContent(draftContent);
      await writeDraftSiteSettings(draftSettings);
    } else {
      await resetDraftsToPublished();
    }

    return NextResponse.json({
      restored: true,
      sourceBackup: { id: backup.id, createdAt: backup.createdAt, label: backup.label },
      restoredFiles: required,
      restoredDrafts: hasDraftSnapshot,
      restoredMedia,
      message: "Content and backed-up media restored. Refresh the public portfolio to view the restored version.",
    }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not restore that backup.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
