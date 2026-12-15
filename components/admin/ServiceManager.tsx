"use client";

import { useEffect, useMemo, useState } from "react";
import DraftPublishControls from "@/components/admin/DraftPublishControls";
import { DEFAULT_SITE_CONTENT } from "@/lib/site-content-defaults";
import type { ServicePageEntry, SiteContent, ServiceProcessStep, ServiceFaq } from "@/lib/site-content-types";

type Notice = { type: "success" | "error"; message: string } | null;

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "new-service";
}
function parseLines(value: string) { return value.split("\n").map((item) => item.trim()).filter(Boolean); }
function parsePairs(value: string) {
  return parseLines(value).map((line, index) => {
    const separator = line.indexOf("|");
    if (separator < 0) return { title: `Step ${index + 1}`, description: line };
    return { title: line.slice(0, separator).trim(), description: line.slice(separator + 1).trim() };
  });
}
function pairsToText(items: Array<{ title: string; description: string }>) {
  return items.map((item) => `${item.title} | ${item.description}`).join("\n");
}
function faqsToText(items: ServiceFaq[]) { return items.map((item) => `${item.question} | ${item.answer}`).join("\n"); }
function parseFaqs(value: string): ServiceFaq[] { return parsePairs(value).map((item) => ({ question: item.title, answer: item.description })); }

function Field({ label, value, onChange, hint, wide = false }: { label: string; value: string; onChange: (value: string) => void; hint?: string; wide?: boolean }) {
  return <label className={`admin-field admin-profile-field${wide ? " admin-profile-field--wide" : ""}`}><span>{label}</span><input value={value} onChange={(event) => onChange(event.target.value)} />{hint ? <small>{hint}</small> : null}</label>;
}
function Area({ label, value, onChange, hint, rows = 4 }: { label: string; value: string; onChange: (value: string) => void; hint?: string; rows?: number }) {
  return <label className="admin-field admin-profile-field admin-profile-field--wide"><span>{label}</span><textarea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} />{hint ? <small>{hint}</small> : null}</label>;
}

export default function ServiceManager() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [selectedId, setSelectedId] = useState(DEFAULT_SITE_CONTENT.services[0]?.id ?? "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/site-content", { cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); throw new Error("Your admin session has expired."); }
      if (!response.ok) throw new Error(result.error || "Could not load service content.");
      return result.content as SiteContent;
    }).then((loaded) => {
      if (!active) return;
      setContent(loaded);
      setSelectedId(loaded.services[0]?.id ?? "");
    }).catch((error: unknown) => {
      if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load services." });
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selected = useMemo(() => content.services.find((service) => service.id === selectedId) ?? null, [content.services, selectedId]);

  function markChange() { setDirty(true); setNotice(null); }
  function updateSelected(patch: Partial<ServicePageEntry>) {
    setContent((current) => ({ ...current, services: current.services.map((service) => service.id === selectedId ? { ...service, ...patch } : service) }));
    markChange();
  }
  function addService() {
    if (content.services.length >= 12) { setNotice({ type: "error", message: "You can manage up to 12 service pages." }); return; }
    const base = `new-service-${Date.now().toString().slice(-6)}`;
    const item: ServicePageEntry = {
      id: base, slug: base, title: "New service", eyebrow: "SERVICE / CAPABILITY", summary: "Write a short summary for this service.",
      intro: "Introduce the service and the problem it helps address.", overview: "Describe the scope and the way this service is delivered.",
      audience: ["Describe the ideal project or client."], deliverables: ["Describe a key deliverable."],
      processSteps: [{ title: "Discover", description: "Understand the project requirements." }, { title: "Deliver", description: "Implement and validate the agreed work." }],
      technologies: ["Add a technology"], outcomes: ["Describe a realistic outcome without making unsupported guarantees."], faqs: [],
      metaTitle: "", metaDescription: "", published: false,
    };
    setContent((current) => ({ ...current, services: [...current.services, item] }));
    setSelectedId(item.id);
    markChange();
  }
  function moveSelected(direction: -1 | 1) {
    const index = content.services.findIndex((item) => item.id === selectedId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= content.services.length) return;
    const next = [...content.services];
    [next[index], next[target]] = [next[target], next[index]];
    setContent((current) => ({ ...current, services: next }));
    markChange();
  }
  function removeSelected() {
    if (!selected) return;
    if (!window.confirm(`Remove the service page “${selected.title}” from the draft?`)) return;
    const next = content.services.filter((item) => item.id !== selectedId);
    if (!next.length) { setNotice({ type: "error", message: "At least one service page must remain. Unpublish a page instead." }); return; }
    setContent((current) => ({ ...current, services: next }));
    setSelectedId(next[0].id);
    markChange();
  }
  async function save() {
    setSaving(true); setNotice(null);
    try {
      const response = await fetch("/api/admin/site-content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not save service drafts.");
      setContent(result.content as SiteContent); setDirty(false);
      setNotice({ type: "success", message: "Service pages saved as drafts. Use global publishing when ready." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) { setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save services." }); }
    finally { setSaving(false); }
  }
  async function logout() { await fetch("/api/admin/session", { method: "DELETE" }); window.location.replace("/admin/login"); }

  return <main className="admin-dashboard admin-profile-page"><header className="admin-topbar">
    <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></a><div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
    <div className="admin-topbar-actions"><a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a><a href="/admin/projects" className="admin-quiet-button">Projects</a><a href="/admin/profile" className="admin-quiet-button">Profile</a><a href="/admin/media" className="admin-quiet-button">Media</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a><a href="/admin/settings" className="admin-quiet-button">Settings</a><a href="/admin/backups" className="admin-quiet-button">Backups</a><a href="/services?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview services ↗</a><button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button></div>
  </header><div className="admin-main-wrap">
    <DraftPublishControls hasUnsavedChanges={dirty} />
    <section className="admin-page-heading"><div><p className="admin-eyebrow">AMANWEBHEAD / SERVICE CONTENT</p><h1>Service <em>pages.</em></h1><p className="admin-page-description">Manage individual service landing pages, their content, search snippets and publishing status. Saved changes remain drafts until global publishing.</p></div><div className="admin-heading-stats"><div><strong>{content.services.length}</strong><span>SERVICE PAGES</span></div><div><strong>{content.services.filter((item) => item.published).length}</strong><span>MARKED LIVE</span></div></div></section>
    {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}
    {loading ? <div className="admin-overview-loading">Loading service content…</div> : <div className="admin-profile-workspace service-manager-workspace">
      <aside className="admin-profile-sidebar"><span className="admin-section-kicker">SERVICE PAGES</span><nav aria-label="Service pages">{content.services.map((item, index) => <button type="button" key={item.id} className={`admin-profile-tab${item.id === selectedId ? " is-active" : ""}`} onClick={() => setSelectedId(item.id)}><span>{String(index + 1).padStart(2, "0")}</span><span className="service-manager-nav-copy"><strong>{item.title}</strong><small>{item.published ? "PUBLISHED WHEN GLOBAL CHANGES ARE PUBLISHED" : "DRAFT / HIDDEN FROM VISITORS"}</small></span><b>↗</b></button>)}</nav><button type="button" className="admin-add-button service-manager-add" onClick={addService}>+ Add service page</button><p className="admin-profile-sidebar-note">Service pages share the Profile & Experience content store and global draft/publish workflow.</p></aside>
      <section className="admin-profile-editor">{selected ? <>
        <div className="admin-profile-editor-heading"><div><span className="admin-section-kicker">EDIT SERVICE / {selected.slug.toUpperCase()}</span><h2>{selected.title}</h2><p>Public URL: <code>/services/{selected.slug}</code></p></div><div className="service-manager-actions"><button type="button" className="admin-square-button" onClick={() => moveSelected(-1)} aria-label="Move service up">↑</button><button type="button" className="admin-square-button" onClick={() => moveSelected(1)} aria-label="Move service down">↓</button><button type="button" className="admin-delete-button" onClick={removeSelected}>Remove</button></div></div>
        <div className="admin-profile-form-grid">
          <Field label="Service title" value={selected.title} onChange={(value) => updateSelected({ title: value })} />
          <Field label="URL slug" value={selected.slug} onChange={(value) => updateSelected({ slug: slugify(value) })} hint="Lowercase letters, numbers and hyphens." />
          <Field label="Eyebrow" value={selected.eyebrow} onChange={(value) => updateSelected({ eyebrow: value })} />
          <Field label="Short summary" value={selected.summary} onChange={(value) => updateSelected({ summary: value })} />
          <Area label="Hero introduction" value={selected.intro} onChange={(value) => updateSelected({ intro: value })} rows={3} />
          <Area label="Service overview" value={selected.overview} onChange={(value) => updateSelected({ overview: value })} rows={5} />
          <Area label="Ideal for (one item per line)" value={selected.audience.join("\n")} onChange={(value) => updateSelected({ audience: parseLines(value) })} rows={4} />
          <Area label="What can be delivered (one item per line)" value={selected.deliverables.join("\n")} onChange={(value) => updateSelected({ deliverables: parseLines(value) })} rows={5} />
          <Area label="Delivery process (Title | Description per line)" value={pairsToText(selected.processSteps)} onChange={(value) => updateSelected({ processSteps: parsePairs(value) as ServiceProcessStep[] })} rows={5} hint="Use one process step per line, separating title and description with |." />
          <Area label="Technologies (one item per line)" value={selected.technologies.join("\n")} onChange={(value) => updateSelected({ technologies: parseLines(value) })} rows={4} />
          <Area label="Outcomes / proof points (one item per line)" value={selected.outcomes.join("\n")} onChange={(value) => updateSelected({ outcomes: parseLines(value) })} rows={4} />
          <Area label="FAQs (Question | Answer per line)" value={faqsToText(selected.faqs)} onChange={(value) => updateSelected({ faqs: parseFaqs(value) })} rows={6} hint="Avoid unsupported guarantees. Leave blank if this service does not need FAQs." />
          <Field label="SEO title" value={selected.metaTitle} onChange={(value) => updateSelected({ metaTitle: value })} />
          <Area label="SEO description" value={selected.metaDescription} onChange={(value) => updateSelected({ metaDescription: value })} rows={3} />
          <label className="admin-service-publish-toggle"><input type="checkbox" checked={selected.published} onChange={(event) => updateSelected({ published: event.target.checked })}/><span><strong>Include this service page in the published website</strong><small>Changes only become public after global publishing.</small></span></label>
        </div>
        <div className="admin-profile-savebar"><span>{dirty ? "You have unsaved service content changes." : "Service content is saved as a draft."}</span><button type="button" className="admin-primary-button" disabled={saving || !dirty} onClick={() => void save()}>{saving ? "Saving…" : "Save service drafts"}<span>↗</span></button></div>
      </> : <div className="admin-project-media-empty">Select a service page or add a new one.</div>}</section>
    </div>}
    <p className="admin-storage-note"><span>LOCAL CONTENT STORAGE</span> Service pages are stored in <code>data/drafts/site-content.json</code> and included in the global publish workflow. Published content remains in <code>data/site-content.json</code>.</p>
  </div></main>;
}
