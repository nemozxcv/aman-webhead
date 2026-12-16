import { NextRequest, NextResponse } from "next/server";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listContentBackups } from "@/lib/content-backup-store";
import {
  getDraftWorkflowStatus,
  readDraftProjects,
  readDraftSiteContent,
  readDraftSiteSettings,
} from "@/lib/draft-content-store";
import { readProjects } from "@/lib/project-store";
import { readSiteSettings } from "@/lib/site-settings-store";
import { readLeads } from "@/lib/lead-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  timestamp: string;
  kind: "draft" | "published" | "backup" | "media" | "lead";
};

async function fileTimestamp(filePath: string): Promise<string | null> {
  try {
    return (await stat(filePath)).mtime.toISOString();
  } catch {
    return null;
  }
}

function indiaDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function readMediaSummary() {
  const directory = path.join(process.cwd(), "public", "uploads", "projects");
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = await Promise.all(entries.filter((entry) => entry.isFile()).map(async (entry) => {
      const details = await stat(path.join(directory, entry.name));
      const extension = path.extname(entry.name).toLowerCase();
      const type = [".mp4", ".webm"].includes(extension) ? "video" : [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"].includes(extension) ? "image" : "other";
      return { type, size: details.size, modifiedAt: details.mtime.toISOString(), name: entry.name };
    }));
    const supported = files.filter((file) => file.type !== "other");
    const latest = supported.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))[0] ?? null;
    return {
      total: supported.length,
      images: supported.filter((file) => file.type === "image").length,
      videos: supported.filter((file) => file.type === "video").length,
      bytes: supported.reduce((total, file) => total + file.size, 0),
      latest,
    };
  } catch {
    return { total: 0, images: 0, videos: 0, bytes: 0, latest: null };
  }
}

export async function GET(request: NextRequest) {
  if (!verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }

  try {
    const [workflow, publishedProjects, draftProjects, draftProfile, publishedSettings, draftSettings, backups, media, leads] = await Promise.all([
      getDraftWorkflowStatus(),
      readProjects(),
      readDraftProjects(),
      readDraftSiteContent(),
      readSiteSettings(),
      readDraftSiteSettings(),
      listContentBackups(),
      readMediaSummary(),
      readLeads(),
    ]);

    const dataDirectory = path.join(process.cwd(), "data");
    const draftDirectory = path.join(dataDirectory, "drafts");
    const activitySources: Array<{ id: string; title: string; detail: string; file: string; href: string; kind: ActivityItem["kind"] }> = [
      { id: "projects-draft", title: "Project drafts updated", detail: "Draft project content", file: path.join(draftDirectory, "projects.json"), href: "/admin/projects", kind: "draft" },
      { id: "profile-draft", title: "Profile drafts updated", detail: "Profile, experience and skills", file: path.join(draftDirectory, "site-content.json"), href: "/admin/profile", kind: "draft" },
      { id: "settings-draft", title: "Website settings drafts updated", detail: "SEO and website identity", file: path.join(draftDirectory, "site-settings.json"), href: "/admin/settings", kind: "draft" },
      { id: "projects-live", title: "Published projects updated", detail: "Public project content", file: path.join(dataDirectory, "projects.json"), href: "/admin/projects", kind: "published" },
      { id: "profile-live", title: "Published profile updated", detail: "Public profile content", file: path.join(dataDirectory, "site-content.json"), href: "/admin/profile", kind: "published" },
      { id: "settings-live", title: "Published website settings updated", detail: "Live SEO and site metadata", file: path.join(dataDirectory, "site-settings.json"), href: "/admin/settings", kind: "published" },
    ];

    const activity = await Promise.all(activitySources.map(async (source) => {
      const timestamp = await fileTimestamp(source.file);
      return timestamp ? { id: source.id, title: source.title, detail: source.detail, href: source.href, timestamp, kind: source.kind } satisfies ActivityItem : null;
    }));

    const recentActivity: ActivityItem[] = activity.filter((item): item is ActivityItem => item !== null);
    if (backups[0]) {
      recentActivity.push({
        id: `backup-${backups[0].id}`,
        title: "Content backup created",
        detail: backups[0].label,
        href: "/admin/backups",
        timestamp: backups[0].createdAt,
        kind: "backup",
      });
    }
    if (media.latest) {
      recentActivity.push({
        id: `media-${media.latest.name}`,
        title: "Media library updated",
        detail: media.latest.name,
        href: "/admin/media",
        timestamp: media.latest.modifiedAt,
        kind: "media",
      });
    }
    const todayKey = indiaDateKey();
    const openLeads = leads.filter((lead) => lead.status !== "won" && lead.status !== "lost" && lead.status !== "archived");
    const followUps = {
      overdue: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt < todayKey).length,
      dueToday: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt === todayKey).length,
      upcoming: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt > todayKey).length,
      unscheduled: openLeads.filter((lead) => !lead.followUpAt).length,
    };

    const latestLead = leads[0] ?? null;
    if (latestLead) {
      recentActivity.push({
        id: `lead-${latestLead.id}`,
        title: "New project inquiry received",
        detail: `${latestLead.name} · ${latestLead.service}`,
        href: "/admin/leads",
        timestamp: latestLead.createdAt,
        kind: "lead",
      });
    }
    recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const publishedCount = publishedProjects.filter((project) => project.published).length;
    const draftOnlyCount = draftProjects.filter((project) => !project.published).length;
    const latestBackup = backups[0] ?? null;
    const latestPublishedAt = await Promise.all([
      fileTimestamp(path.join(dataDirectory, "projects.json")),
      fileTimestamp(path.join(dataDirectory, "site-content.json")),
      fileTimestamp(path.join(dataDirectory, "site-settings.json")),
    ]).then((values) => values.filter((value): value is string => Boolean(value)).sort().reverse()[0] ?? null);

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      site: { name: draftSettings.siteName, url: draftSettings.siteUrl, profileName: draftProfile.profile.fullName },
      projects: {
        total: draftProjects.length,
        published: publishedCount,
        draftOnly: draftOnlyCount,
        changed: workflow.projects.changed,
        featured: draftProjects.filter((project) => project.featured).length,
      },
      profile: {
        changed: workflow.profile.changed,
        roles: draftProfile.experience.length,
        education: draftProfile.education.length,
        skills: draftProfile.skills.length,
        disciplines: draftProfile.disciplines.length,
        hasUnpublishedChanges: workflow.profile.changed,
      },
      settings: { changed: workflow.settings.changed, indexingEnabled: publishedSettings.robotsIndex },
      workflow,
      media,
      leads: {
        total: leads.length,
        new: leads.filter((lead) => lead.status === "new").length,
        active: leads.filter((lead) => lead.status === "contacted" || lead.status === "qualified").length,
        followUps,
      },
      backups: { total: backups.length, latest: latestBackup, maximumRetained: 30 },
      recentActivity: recentActivity.slice(0, 8),
      updatedAt: latestPublishedAt,
      preview: { available: true, href: "/?preview=1" },
    }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the CMS overview.";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  }
}
