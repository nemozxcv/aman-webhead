"use client";

import BrandLogo from "@/components/BrandLogo";

import { useCallback, useEffect, useState } from "react";

type BackupSummary = {
  id: string;
  createdAt: string;
  label: string;
  files: string[];
  mediaCount: number;
};

type Notice = { type: "success" | "error"; message: string } | null;

export default function BackupManager() {
  const [backups, setBackups] = useState<BackupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [label, setLabel] = useState("Before content update");
  const [notice, setNotice] = useState<Notice>(null);

  const loadBackups = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/backups", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not load backups.");
      setBackups(Array.isArray(result.backups) ? result.backups : []);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load backups." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBackups(); }, [loadBackups]);

  async function createBackup() {
    setCreating(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not create a backup.");
      setBackups(Array.isArray(result.backups) ? result.backups : []);
      setNotice({ type: "success", message: `Backup created: ${result.backup?.id ?? "saved"}.` });
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not create a backup." });
    } finally {
      setCreating(false);
    }
  }

  async function restoreBackup(backup: BackupSummary) {
    const confirmed = window.confirm(
      `Restore “${backup.label}” from ${new Date(backup.createdAt).toLocaleString()}?\n\nYour current CMS content will first be saved as a safety backup.`,
    );
    if (!confirmed) return;

    setRestoringId(backup.id);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: backup.id }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not restore this backup.");
      await loadBackups();
      setNotice({ type: "success", message: result.message || "Backup restored. Refresh your public portfolio." });
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not restore this backup." });
    } finally {
      setRestoringId(null);
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  return (
    <main className="admin-dashboard admin-backups-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><BrandLogo alt="" /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <div className="admin-topbar-actions">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/profile" className="admin-quiet-button">Site profile</a>
          <a href="/admin/media" className="admin-quiet-button">Media library</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/settings" className="admin-quiet-button">Website settings</a>
          <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview drafts ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / CONTENT SAFETY</p>
            <h1>Backups <em>& restore.</em></h1>
            <p className="admin-page-description">Create safe restore points for your portfolio content. CMS saves create content safety snapshots. Manual backups and pre-publish snapshots also include uploaded project media.</p>
          </div>
          <div className="admin-heading-stats">
            <div><strong>{backups.length}</strong><span>AVAILABLE BACKUPS</span></div>
            <div><strong>20</strong><span>MAXIMUM RETAINED</span></div>
          </div>
        </section>

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <section className="admin-backup-create">
          <div>
            <span className="admin-section-kicker">MANUAL RESTORE POINT</span>
            <h2>Create a content backup</h2>
            <p>Save published content, editable drafts and uploaded project media together before a major edit.</p>
          </div>
          <div className="admin-backup-create-actions">
            <label className="admin-field">
              <span>Backup label</span>
              <input value={label} maxLength={100} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Before portfolio refresh" />
            </label>
            <button type="button" className="admin-save-button" onClick={() => void createBackup()} disabled={creating || !label.trim()}>
              {creating ? "Creating backup…" : "Create backup"}<span>↗</span>
            </button>
          </div>
        </section>

        <section className="admin-backup-section">
          <div className="admin-backup-section-heading">
            <div><span className="admin-section-kicker">RESTORE POINTS</span><h2>Backup history</h2></div>
            <button type="button" className="admin-quiet-button" onClick={() => void loadBackups()} disabled={loading}>Refresh list ↻</button>
          </div>

          {loading ? <div className="admin-backup-empty">Loading backup history…</div> : backups.length ? (
            <div className="admin-backup-list">
              {backups.map((backup) => (
                <article className="admin-backup-card" key={backup.id}>
                  <div className="admin-backup-card-icon" aria-hidden="true">↺</div>
                  <div className="admin-backup-card-copy">
                    <strong>{backup.label}</strong>
                    <span>{new Date(backup.createdAt).toLocaleString()}</span>
                    <small>{backup.files.join(" · ")}{backup.mediaCount ? ` · ${backup.mediaCount} media files` : " · Content only"}</small>
                    <code>{backup.id}</code>
                  </div>
                  <button type="button" className="admin-backup-restore" onClick={() => void restoreBackup(backup)} disabled={Boolean(restoringId)}>
                    {restoringId === backup.id ? "Restoring…" : "Restore this backup ↗"}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="admin-backup-empty">
              <span aria-hidden="true">↺</span>
              <strong>No backups yet</strong>
              <p>Create your first backup before making significant content changes. Automatic backups will appear here after your next CMS save.</p>
            </div>
          )}
        </section>

        <aside className="admin-backup-warning">
          <strong>What is included?</strong>
          <p>Manual backups include published content, draft content and uploaded project images/videos. Backups do not include your source code, resume PDF outside the project media folder, node_modules, or environment variables. Keep a separate copy of the complete project folder as well.</p>
        </aside>

        <div className="admin-backup-footer-actions">
          <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview saved projects, including drafts ↗</a>
          <a href="/admin/projects" className="admin-quiet-button">Back to project studio</a>
        </div>
      </div>
    </main>
  );
}
