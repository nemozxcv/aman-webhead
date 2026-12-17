"use client";

import { useCallback, useEffect, useState } from "react";

type WorkflowStatus = {
  hasUnpublishedChanges: boolean;
  changedSections: string[];
  projects: { total: number; unpublished: number; changed: boolean };
  profile: { changed: boolean };
  settings: { changed: boolean };
};
type Notice = { type: "success" | "error"; message: string } | null;

export default function DraftPublishControls({ hasUnsavedChanges = false }: { hasUnsavedChanges?: boolean }) {
  const [status, setStatus] = useState<WorkflowStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const loadStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/workflow", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not load publishing status.");
      setStatus(result as WorkflowStatus);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load publishing status." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    const handleSaved = () => { void loadStatus(); };
    window.addEventListener("amanwebhead:drafts-saved", handleSaved);
    return () => window.removeEventListener("amanwebhead:drafts-saved", handleSaved);
  }, [loadStatus]);

  async function publishAll() {
    if (!window.confirm("Publish all saved project, profile and website setting drafts to the public portfolio?")) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/publish", { method: "POST" });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Publishing failed.");
      setStatus(result.status as WorkflowStatus);
      setNotice({ type: "success", message: result.message || "All saved changes are live." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Publishing failed." });
    } finally { setBusy(false); }
  }

  async function discardAll() {
    if (!window.confirm("Discard every saved draft and restore the current published content in the editors? This cannot be undone.")) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/discard-drafts", { method: "POST" });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not discard drafts.");
      setStatus(result.status as WorkflowStatus);
      setNotice({ type: "success", message: result.message || "Drafts discarded." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
      window.setTimeout(() => window.location.reload(), 250);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not discard drafts." });
    } finally { setBusy(false); }
  }

  const changed = status?.hasUnpublishedChanges === true;

  return (
    <section className={`admin-workflow-panel${changed ? " is-pending" : " is-clean"}`} aria-label="Global publishing workflow">
      <div className="admin-workflow-copy">
        <span className="admin-section-kicker">GLOBAL PUBLISHING</span>
        <strong>{loading ? "Checking draft status…" : hasUnsavedChanges ? "The current editor has unsaved changes" : changed ? `${status?.changedSections.length ?? 0} section(s) have saved drafts` : "Published content is up to date"}</strong>
        <p>{loading ? "Reading saved draft and published versions." : hasUnsavedChanges ? "Save the changes in this editor before publishing the global draft." : changed ? status?.changedSections.join(" · ") : "Your public portfolio is showing the latest published version."}</p>
        {notice ? <small className={`admin-workflow-notice is-${notice.type}`} role="status">{notice.message}</small> : null}
      </div>
      <div className="admin-workflow-actions">
        <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview drafts ↗</a>
        <button type="button" className="admin-quiet-button" onClick={discardAll} disabled={!changed || busy || loading}>Discard drafts</button>
        <button type="button" className="admin-save-button" onClick={publishAll} disabled={!changed || busy || loading || hasUnsavedChanges}>{busy ? "Working…" : "Publish all changes ↗"}</button>
      </div>
    </section>
  );
}
