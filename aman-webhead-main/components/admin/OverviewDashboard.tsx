"use client";

import BrandLogo from "@/components/BrandLogo";

import { useCallback, useEffect, useState } from "react";

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  timestamp: string;
  kind: "draft" | "published" | "backup" | "media" | "lead";
};

type OverviewData = {
  generatedAt: string;
  site: { name: string; url: string; profileName: string };
  projects: { total: number; published: number; draftOnly: number; changed: boolean; featured: number };
  profile: { changed: boolean; roles: number; education: number; skills: number; disciplines: number; hasUnpublishedChanges: boolean };
  settings: { changed: boolean; indexingEnabled: boolean };
  workflow: { hasUnpublishedChanges: boolean; changedSections: string[] };
  media: { total: number; images: number; videos: number; bytes: number };
  leads: { total: number; new: number; active: number; followUps: { overdue: number; dueToday: number; upcoming: number; unscheduled: number } };
  backups: { total: number; latest: { id: string; label: string; createdAt: string } | null; maximumRetained: number };
  recentActivity: ActivityItem[];
  updatedAt: string | null;
  preview: { available: boolean; href: string };
};

type Notice = { type: "success" | "error"; message: string } | null;

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available yet";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

function relativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const delta = Date.now() - date.getTime();
  if (delta < 60_000) return "Just now";
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)} min ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)} hr ago`;
  if (delta < 604_800_000) return `${Math.floor(delta / 86_400_000)} days ago`;
  return formatDate(value);
}

export default function OverviewDashboard() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const loadOverview = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not load your CMS overview.");
      setData(result as OverviewData);
      setNotice(null);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load your CMS overview." });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    const handleDraftSaved = () => { void loadOverview(true); };
    window.addEventListener("amanwebhead:drafts-saved", handleDraftSaved);
    return () => window.removeEventListener("amanwebhead:drafts-saved", handleDraftSaved);
  }, [loadOverview]);

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  const changedCount = data?.workflow.changedSections.length ?? 0;

  return (
    <main className="admin-dashboard admin-overview-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><BrandLogo alt="" /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <nav className="admin-topbar-actions" aria-label="Admin navigation">
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/profile" className="admin-quiet-button">Site profile</a>
          <a href="/admin/services" className="admin-quiet-button">Service pages</a>
          <a href="/admin/media" className="admin-quiet-button">Media library</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/settings" className="admin-quiet-button">Website settings</a>
          <a href="/admin/email" className="admin-quiet-button">Email</a>
          <a href="/admin/backups" className="admin-quiet-button">Backups</a>
          <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview drafts ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </nav>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-overview-welcome">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / WORKSPACE</p>
            <h1>Good to see you, <em>{data?.site.profileName || "Aman"}.</em></h1>
            <p className="admin-page-description">Your portfolio content, media and publishing activity in one place.</p>
          </div>
          <div className="admin-overview-welcome-actions">
            <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview portfolio ↗</a>
            <button type="button" className="admin-save-button" onClick={() => void loadOverview(true)} disabled={loading || refreshing}>{refreshing ? "Refreshing…" : "Refresh overview ↻"}</button>
          </div>
        </section>

        {notice ? <div className="admin-notice admin-notice--error" role="alert">{notice.message}</div> : null}

        {loading ? (
          <div className="admin-overview-loading">Loading your workspace…</div>
        ) : data ? (
          <>
            <section className="admin-overview-stat-grid" aria-label="Portfolio summary">
              <article className="admin-overview-stat-card"><span className="admin-section-kicker">LIVE PROJECTS</span><strong>{data.projects.published}</strong><small>of {data.projects.total} saved projects</small><a href="/admin/projects">Manage projects ↗</a></article>
              <article className="admin-overview-stat-card"><span className="admin-section-kicker">MEDIA ASSETS</span><strong>{data.media.total}</strong><small>{data.media.images} images · {data.media.videos} videos</small><a href="/admin/media">Open media library ↗</a></article>
              <article className="admin-overview-stat-card"><span className="admin-section-kicker">CONTENT BACKUPS</span><strong>{data.backups.total}<span>/{data.backups.maximumRetained}</span></strong><small>{data.backups.latest ? `Latest: ${relativeTime(data.backups.latest.createdAt)}` : "Create your first restore point"}</small><a href="/admin/backups">Manage backups ↗</a></article>
              <article className={`admin-overview-stat-card${data.workflow.hasUnpublishedChanges ? " is-pending" : ""}`}><span className="admin-section-kicker">PUBLISHING STATUS</span><strong>{data.workflow.hasUnpublishedChanges ? changedCount : "✓"}</strong><small>{data.workflow.hasUnpublishedChanges ? "sections with draft changes" : "Everything is up to date"}</small><a href="/admin/projects">Review content ↗</a></article>
              <article className={`admin-overview-stat-card${data.leads.new ? " is-pending" : ""}`}><span className="admin-section-kicker">NEW INQUIRIES</span><strong>{data.leads.new}</strong><small>{data.leads.total} total · {data.leads.active} in progress</small><a href="/admin/leads">Open lead inbox ↗</a></article>
              <article className={`admin-overview-stat-card${data.leads.followUps.overdue ? " is-pending" : ""}`}><span className="admin-section-kicker">FOLLOW-UP QUEUE</span><strong>{data.leads.followUps.overdue + data.leads.followUps.dueToday}</strong><small>{data.leads.followUps.overdue} overdue · {data.leads.followUps.dueToday} due today</small><a href="/admin/leads">Review follow-ups ↗</a></article>
            </section>

            <section className={`admin-overview-publish-card${data.workflow.hasUnpublishedChanges ? " is-pending" : ""}`}>
              <div className="admin-overview-publish-mark" aria-hidden="true">{data.workflow.hasUnpublishedChanges ? "↗" : "✓"}</div>
              <div className="admin-overview-publish-copy">
                <span className="admin-section-kicker">GLOBAL PUBLISHING</span>
                <h2>{data.workflow.hasUnpublishedChanges ? "Your workspace has unpublished changes." : "Your public portfolio is up to date."}</h2>
                <p>{data.workflow.hasUnpublishedChanges ? data.workflow.changedSections.join(" · ") : "Edits saved in the CMS are synchronized with the current public version."}</p>
              </div>
              <div className="admin-overview-publish-actions">
                <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview draft ↗</a>
                <a href="/admin/projects" className="admin-save-button">Review & publish ↗</a>
              </div>
            </section>

            <div className="admin-overview-content-grid">
              <section className="admin-overview-panel admin-overview-modules">
                <div className="admin-overview-panel-heading"><div><span className="admin-section-kicker">CONTENT MANAGEMENT</span><h2>Your content</h2></div><span className="admin-overview-panel-meta">9 MODULES</span></div>
                <div className="admin-overview-module-list">
                  <a href="/admin/builder" className="admin-overview-module"><span className="admin-overview-module-icon">▦</span><span><strong>Website editor</strong><small>Edit homepage text and adjust section, column and element spacing</small></span><span className="admin-overview-module-status">DESIGN</span><b>↗</b></a>
                  <a href="/admin/visual-studio" className="admin-overview-module"><span className="admin-overview-module-icon">✣</span><span><strong>Visual Studio</strong><small>Build editable page layouts with widgets, nested containers and responsive styles</small></span><span className="admin-overview-module-status">BETA</span><b>↗</b></a>
                  <a href="/admin/projects" className="admin-overview-module"><span className="admin-overview-module-icon">▤</span><span><strong>Projects</strong><small>{data.projects.total} projects · {data.projects.featured}/3 featured positions</small></span><span className="admin-overview-module-status">{data.projects.changed ? "DRAFT CHANGES" : "UP TO DATE"}</span><b>↗</b></a>
                  <a href="/admin/services" className="admin-overview-module"><span className="admin-overview-module-icon">✧</span><span><strong>Service pages</strong><small>Manage service landing pages, FAQs and SEO</small></span><span className="admin-overview-module-status">CONTENT</span><b>↗</b></a>
                  <a href="/admin/profile" className="admin-overview-module"><span className="admin-overview-module-icon">◉</span><span><strong>Profile & experience</strong><small>{data.profile.roles} roles · {data.profile.education} education entries · {data.profile.skills} skills</small></span><span className="admin-overview-module-status">{data.profile.changed ? "DRAFT CHANGES" : "UP TO DATE"}</span><b>↗</b></a>
                  <a href="/admin/media" className="admin-overview-module"><span className="admin-overview-module-icon">▧</span><span><strong>Media library</strong><small>{data.media.images} images · {data.media.videos} videos · {formatBytes(data.media.bytes)}</small></span><span className="admin-overview-module-status">{data.media.total ? "ASSETS READY" : "NO ASSETS YET"}</span><b>↗</b></a>
                  <a href="/admin/settings" className="admin-overview-module"><span className="admin-overview-module-icon">⌘</span><span><strong>Website settings & SEO</strong><small>{data.settings.indexingEnabled ? "Search indexing enabled" : "Search indexing disabled"}</small></span><span className="admin-overview-module-status">{data.settings.changed ? "DRAFT CHANGES" : "UP TO DATE"}</span><b>↗</b></a>
                  <a href="/admin/leads" className="admin-overview-module"><span className="admin-overview-module-icon">✉</span><span><strong>Lead inbox</strong><small>{data.leads.new} new inquiries · {data.leads.total} total records</small></span><span className="admin-overview-module-status">{data.leads.new ? "FOLLOW UP" : "INBOX"}</span><b>↗</b></a>
                  <a href="/admin/email" className="admin-overview-module"><span className="admin-overview-module-icon">↗</span><span><strong>Email delivery</strong><small>SMTP notifications and lead replies</small></span><span className="admin-overview-module-status">COMMUNICATION</span><b>↗</b></a>
                  <a href="/admin/backups" className="admin-overview-module"><span className="admin-overview-module-icon">↺</span><span><strong>Backups & restore</strong><small>{data.backups.total} restore points · {data.backups.latest ? formatDate(data.backups.latest.createdAt) : "No restore points yet"}</small></span><span className="admin-overview-module-status">{data.backups.total ? "PROTECTED" : "ACTION NEEDED"}</span><b>↗</b></a>
                </div>
              </section>

              <aside className="admin-overview-side-column">
                <section className="admin-overview-panel admin-overview-activity">
                  <div className="admin-overview-panel-heading"><div><span className="admin-section-kicker">WORKSPACE TIMELINE</span><h2>Recent activity</h2></div></div>
                  {data.recentActivity.length ? <ol className="admin-overview-activity-list">{data.recentActivity.slice(0, 6).map((item) => <li key={item.id}><span className={`admin-overview-activity-dot is-${item.kind}`} /><div><a href={item.href}>{item.title} ↗</a><small>{item.detail}</small><time dateTime={item.timestamp}>{relativeTime(item.timestamp)}</time></div></li>)}</ol> : <div className="admin-overview-empty">Your CMS activity will appear here after you save content or create a backup.</div>}
                </section>

                <section className="admin-overview-panel admin-overview-storage">
                  <div className="admin-overview-panel-heading"><div><span className="admin-section-kicker">LOCAL WORKSPACE</span><h2>Storage overview</h2></div></div>
                  <div className="admin-overview-storage-row"><span>Content files</span><strong>3 JSON files</strong></div>
                  <div className="admin-overview-storage-row"><span>Media storage</span><strong>{formatBytes(data.media.bytes)}</strong></div>
                  <div className="admin-overview-storage-row"><span>Last published update</span><strong>{data.updatedAt ? formatDate(data.updatedAt) : "Not available"}</strong></div>
                  <p>Content and uploads are stored on this project's local filesystem. Include <code>data</code>, <code>public/uploads</code> and the private <code>data/leads.json</code> file in your manual backups. Lead records are excluded from content snapshots.</p>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <div className="admin-overview-loading">The workspace overview could not be loaded. Refresh to try again.</div>
        )}
      </div>
    </main>
  );
}
