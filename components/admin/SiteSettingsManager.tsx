"use client";

import { useEffect, useMemo, useState } from "react";
import DraftPublishControls from "@/components/admin/DraftPublishControls";
import type { SiteSettings } from "@/lib/site-settings-types";

type Notice = { type: "success" | "error"; message: string } | null;

const splitLines = (value: string) => value.split("\n").map((item) => item.trim()).filter(Boolean);

function Field({
  label,
  value,
  onChange,
  hint,
  placeholder,
  wide = false,
  multiline = false,
  rows = 3,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  wide?: boolean;
  multiline?: boolean;
  rows?: number;
  type?: string;
}) {
  return (
    <label className={`admin-field${wide ? " admin-field--wide" : ""}`}>
      <span>{label}</span>
      {multiline ? (
        <textarea value={value} rows={rows} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="admin-setting-toggle">
      <span className="admin-setting-toggle-copy"><strong>{label}</strong><small>{description}</small></span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="admin-setting-switch" aria-hidden="true" />
    </label>
  );
}

export default function SiteSettingsManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [keywordsText, setKeywordsText] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/site-settings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session has expired.");
        }
        if (!response.ok) throw new Error(result.error || "Unable to load website settings.");
        return result.settings as SiteSettings;
      })
      .then((loaded) => {
        if (!active) return;
        setSettings(loaded);
        setKeywordsText(loaded.keywords.join("\n"));
      })
      .catch((error: unknown) => {
        if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Unable to load website settings." });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setSettings((current) => current ? { ...current, [key]: value } : current);
    setDirty(true);
    setNotice(null);
  }

  function updateKeywords(value: string) {
    setKeywordsText(value);
    update("keywords", splitLines(value));
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not save website settings.");
      setSettings(result.settings as SiteSettings);
      setKeywordsText((result.settings as SiteSettings).keywords.join("\n"));
      setDirty(false);
      setNotice({ type: "success", message: "Website settings saved as drafts. Publish all changes when ready." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save website settings." });
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  const previewUrl = useMemo(() => {
    if (!settings) return "";
    try { return new URL(settings.canonicalUrl, settings.siteUrl).toString(); }
    catch { return settings.siteUrl; }
  }, [settings]);

  if (loading) return <main className="admin-dashboard"><div className="admin-main-wrap"><p className="admin-page-description">Loading website settings…</p></div></main>;
  if (!settings) return <main className="admin-dashboard"><div className="admin-main-wrap"><div className="admin-notice admin-notice--error">{notice?.message ?? "Website settings could not be loaded."}</div></div></main>;

  return (
    <main className="admin-dashboard">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <div className="admin-topbar-actions">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/profile" className="admin-quiet-button">Site profile</a>
          <a href="/admin/media" className="admin-quiet-button">Media library</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/backups" className="admin-quiet-button">Backups</a>
          <a href="/" target="_blank" rel="noreferrer" className="admin-quiet-button">View website ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-main-wrap admin-settings-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / CONFIGURATION</p>
            <h1>Website <em>settings.</em></h1>
            <p className="admin-page-description">Manage search metadata, social previews, canonical URL, structured data and indexing preferences. These settings do not change the visual design.</p>
          </div>
          <div className="admin-settings-actions">
            <span className={dirty ? "admin-dirty-label" : "admin-clean-label"}>{dirty ? "UNSAVED CHANGES" : "ALL CHANGES SAVED"}</span>
            <button className="admin-save-button" type="button" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save settings"}</button>
          </div>
        </section>

        <DraftPublishControls hasUnsavedChanges={dirty} />

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <div className="admin-settings-layout">
          <div className="admin-settings-main">
            <section className="admin-settings-card">
              <div className="admin-settings-card-heading"><span className="admin-section-kicker">01 / GENERAL</span><h2>Website identity</h2><p>Set your real public domain before launch. Keep localhost while developing.</p></div>
              <div className="admin-form-grid">
                <Field label="Website name" value={settings.siteName} onChange={(value) => update("siteName", value)} />
                <Field label="Website base URL" value={settings.siteUrl} onChange={(value) => update("siteUrl", value)} placeholder="https://yourdomain.com" hint="Use the full HTTPS domain when the website is live." />
                <Field label="Homepage title" value={settings.pageTitle} onChange={(value) => update("pageTitle", value)} wide />
                <Field label="Title template" value={settings.titleTemplate} onChange={(value) => update("titleTemplate", value)} wide hint="Keep %s in the template. It marks where a page title is inserted." />
                <Field label="Meta description" value={settings.metaDescription} onChange={(value) => update("metaDescription", value)} multiline rows={4} wide hint={`${settings.metaDescription.length}/320 characters. A concise summary helps search engines and visitors understand the page.`} />
                <Field label="SEO keywords (one per line)" value={keywordsText} onChange={updateKeywords} multiline rows={5} wide hint="Keywords are provided as metadata; search engines may choose not to use them." />
                <Field label="Canonical URL" value={settings.canonicalUrl} onChange={(value) => update("canonicalUrl", value)} wide hint="Usually / for the homepage. Use a full URL only when canonicalizing to another domain or path." />
              </div>
            </section>

            <section className="admin-settings-card">
              <div className="admin-settings-card-heading"><span className="admin-section-kicker">02 / SOCIAL PREVIEW</span><h2>Open Graph & X card</h2><p>Control the title, summary and preview images shown when the portfolio is shared.</p></div>
              <div className="admin-form-grid">
                <Field label="Open Graph title" value={settings.ogTitle} onChange={(value) => update("ogTitle", value)} wide />
                <Field label="Open Graph description" value={settings.ogDescription} onChange={(value) => update("ogDescription", value)} multiline rows={3} wide />
                <Field label="Open Graph image path" value={settings.ogImage} onChange={(value) => update("ogImage", value)} wide placeholder="/uploads/projects/portfolio-share.webp" hint="Choose an image uploaded in Media Library. Use its public path, for example /uploads/projects/filename.webp. Leave blank to use the generated default image." />
                <Field label="X / Twitter title" value={settings.twitterTitle} onChange={(value) => update("twitterTitle", value)} wide />
                <Field label="X / Twitter description" value={settings.twitterDescription} onChange={(value) => update("twitterDescription", value)} multiline rows={3} wide />
                <Field label="X / Twitter image path" value={settings.twitterImage} onChange={(value) => update("twitterImage", value)} wide placeholder="/uploads/projects/portfolio-share.webp" hint="Leave blank to use the generated default image." />
                <label className="admin-field"><span>X / Twitter card format</span><select value={settings.twitterCard} onChange={(event) => update("twitterCard", event.target.value as SiteSettings["twitterCard"])}><option value="summary_large_image">Large image preview</option><option value="summary">Compact summary</option></select></label>
                <Field label="Favicon path" value={settings.faviconPath} onChange={(value) => update("faviconPath", value)} hint="Example: /uploads/projects/amanwebhead-icon.png. Use an image uploaded in the Media Library." />
                <Field label="Apple touch icon path" value={settings.appleIconPath} onChange={(value) => update("appleIconPath", value)} hint="Usually a square PNG, ideally 180 × 180 pixels." />
              </div>
              <p className="admin-settings-help">Social platforms cache previews. After publishing changes, use the platform's link-preview debugger or share inspector to request a fresh preview.</p>
            </section>

            <section className="admin-settings-card">
              <div className="admin-settings-card-heading"><span className="admin-section-kicker">03 / STRUCTURED DATA</span><h2>Person schema</h2><p>Help search engines understand the person represented by this portfolio.</p></div>
              <div className="admin-form-grid">
                <Field label="Person name" value={settings.schemaName} onChange={(value) => update("schemaName", value)} />
                <Field label="Professional title" value={settings.schemaJobTitle} onChange={(value) => update("schemaJobTitle", value)} />
                <Field label="Location" value={settings.schemaLocation} onChange={(value) => update("schemaLocation", value)} />
                <Field label="GitHub profile URL" value={settings.githubUrl} onChange={(value) => update("githubUrl", value)} />
                <Field label="LinkedIn profile URL" value={settings.linkedinUrl} onChange={(value) => update("linkedinUrl", value)} />
              </div>
            </section>

            <section className="admin-settings-card">
              <div className="admin-settings-card-heading"><span className="admin-section-kicker">04 / SEARCH ENGINE ACCESS</span><h2>Indexing & sitemap</h2><p>Only enable indexing when the public website is ready to be discovered.</p></div>
              <div className="admin-settings-toggles">
                <Toggle label="Allow search indexing" description="When enabled, robots.txt permits search engines to crawl public pages. Disable to disallow indexing." checked={settings.robotsIndex} onChange={(value) => update("robotsIndex", value)} />
                <Toggle label="Allow following links" description="Controls the follow directive for crawlers." checked={settings.robotsFollow} onChange={(value) => update("robotsFollow", value)} />
                <Toggle label="Publish sitemap.xml" description="Include the website sitemap URL in robots.txt and serve the sitemap route." checked={settings.sitemapEnabled} onChange={(value) => update("sitemapEnabled", value)} />
              </div>
              {!settings.robotsIndex ? <p className="admin-settings-warning">Search indexing is currently disabled. Search engines may remove the site from results while this remains off.</p> : null}
            </section>
          </div>

          <aside className="admin-settings-aside">
            <div className="admin-settings-preview">
              <span className="admin-section-kicker">SEARCH PREVIEW</span>
              <p className="admin-preview-domain">{previewUrl}</p>
              <h3>{settings.pageTitle}</h3>
              <p>{settings.metaDescription}</p>
              <small>This is an approximate preview. Search engines may rewrite titles and descriptions.</small>
            </div>
            <div className="admin-settings-preview admin-settings-checklist">
              <span className="admin-section-kicker">LAUNCH CHECKLIST</span>
              <ul>
                <li className={settings.siteUrl.startsWith("https://") && !settings.siteUrl.includes("localhost") ? "is-done" : ""}>Production HTTPS domain configured</li>
                <li className={settings.pageTitle.length >= 25 ? "is-done" : ""}>Homepage title has useful detail</li>
                <li className={settings.metaDescription.length >= 80 ? "is-done" : ""}>Meta description is descriptive</li>
                <li className={settings.ogImage || settings.twitterImage ? "is-done" : ""}>Custom social image selected</li>
                <li className={settings.robotsIndex ? "is-done" : ""}>Search indexing enabled</li>
              </ul>
              <a href="/admin/media" className="admin-inline-link">Open media library ↗</a>
            </div>
            <div className="admin-settings-preview">
              <span className="admin-section-kicker">CONTENT STORAGE</span>
              <p className="admin-storage-path">data/drafts/site-settings.json</p>
              <p>These settings are staged in data/drafts/site-settings.json and become public after global publishing.</p>
            </div>
          </aside>
        </div>

        <div className="admin-settings-bottom-save"><span>{dirty ? "You have unsaved changes." : "Your website settings are up to date."}</span><button className="admin-save-button" type="button" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save settings"}</button></div>
      </div>
    </main>
  );
}
