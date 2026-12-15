"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SITE_CONTENT } from "@/lib/site-content-defaults";
import DraftPublishControls from "@/components/admin/DraftPublishControls";
import type {
  DisciplineEntry,
  EducationEntry,
  ExperienceEntry,
  SiteContent,
} from "@/lib/site-content-types";

type Tab = "profile" | "experience" | "education" | "skills" | "disciplines" | "contact";
type Notice = { type: "success" | "error"; message: string } | null;

const TABS: { id: Tab; label: string; note: string }[] = [
  { id: "profile", label: "Profile", note: "Your identity, introduction and biography." },
  { id: "experience", label: "Experience", note: "Your professional roles and responsibilities." },
  { id: "education", label: "Education", note: "Your qualifications and academic background." },
  { id: "skills", label: "Skills", note: "The draggable skills shown in the portfolio." },
  { id: "disciplines", label: "Core disciplines", note: "The capability cards in the What I Build section." },
  { id: "contact", label: "Contact", note: "Your contact links, button labels and resume path." },
];

function lines(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function slugify(value: string, fallback: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || fallback;
}

function moveEntry<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function Field({ label, value, onChange, placeholder, type = "text", hint }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <label className="admin-field admin-profile-field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function TextAreaField({ label, value, onChange, hint, rows = 5, placeholder }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="admin-field admin-profile-field admin-profile-field--wide">
      <span>{label}</span>
      <textarea rows={rows} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export default function ProfileManager() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [tab, setTab] = useState<Tab>("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/site-content", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session has expired.");
        }
        if (!response.ok) throw new Error(result.error || "Could not load site content.");
        return result.content as SiteContent;
      })
      .then((loaded) => { if (active) setContent(loaded); })
      .catch((error: unknown) => {
        if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load site content." });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0];
  const experienceCount = content.experience.length;

  function updateProfile<K extends keyof SiteContent["profile"]>(key: K, value: SiteContent["profile"][K]) {
    setContent((current) => ({ ...current, profile: { ...current.profile, [key]: value } }));
    setDirty(true);
    setNotice(null);
  }

  function updateContact<K extends keyof SiteContent["contact"]>(key: K, value: SiteContent["contact"][K]) {
    setContent((current) => ({ ...current, contact: { ...current.contact, [key]: value } }));
    setDirty(true);
    setNotice(null);
  }

  function updateExperience(index: number, patch: Partial<ExperienceEntry>) {
    setContent((current) => ({
      ...current,
      experience: current.experience.map((entry, i) => i === index ? { ...entry, ...patch } : entry),
    }));
    setDirty(true);
    setNotice(null);
  }

  function updateEducation(index: number, patch: Partial<EducationEntry>) {
    setContent((current) => ({
      ...current,
      education: current.education.map((entry, i) => i === index ? { ...entry, ...patch } : entry),
    }));
    setDirty(true);
    setNotice(null);
  }

  function updateDiscipline(index: number, patch: Partial<DisciplineEntry>) {
    setContent((current) => ({
      ...current,
      disciplines: current.disciplines.map((entry, i) => i === index ? { ...entry, ...patch } : entry),
    }));
    setDirty(true);
    setNotice(null);
  }

  function moveExperience(index: number, direction: -1 | 1) {
    setContent((current) => ({ ...current, experience: moveEntry(current.experience, index, direction) }));
    setDirty(true);
  }

  function moveEducation(index: number, direction: -1 | 1) {
    setContent((current) => ({ ...current, education: moveEntry(current.education, index, direction) }));
    setDirty(true);
  }

  function moveDiscipline(index: number, direction: -1 | 1) {
    setContent((current) => ({ ...current, disciplines: moveEntry(current.disciplines, index, direction) }));
    setDirty(true);
  }

  function addExperience() {
    const item: ExperienceEntry = { id: `experience-${Date.now()}`, role: "New role", company: "Company name", period: "Period", highlights: [] };
    setContent((current) => ({ ...current, experience: [...current.experience, item] }));
    setDirty(true);
  }

  function addEducation() {
    const item: EducationEntry = { id: `education-${Date.now()}`, qualification: "Qualification", institution: "Institution", affiliation: "", period: "", result: "" };
    setContent((current) => ({ ...current, education: [...current.education, item] }));
    setDirty(true);
  }

  function addDiscipline() {
    const item: DisciplineEntry = { id: `discipline-${Date.now()}`, status: "SPECIALTY", title: "New discipline", description: "Describe this capability.", tags: [], steps: ["DISCOVER", "DELIVER"] };
    setContent((current) => ({ ...current, disciplines: [...current.disciplines, item] }));
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not save site content.");
      setContent(result.content as SiteContent);
      setDirty(false);
      setNotice({ type: "success", message: "Profile changes saved as drafts. Publish all changes when ready." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save site content." });
    } finally { setSaving(false); }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  return (
    <main className="admin-dashboard admin-profile-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <div className="admin-topbar-actions">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/media" className="admin-quiet-button">Media library</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/services" className="admin-quiet-button">Service pages</a><a href="/admin/settings" className="admin-quiet-button">Website settings</a>
          <a href="/admin/backups" className="admin-quiet-button">Backups</a>
          <a href="/" target="_blank" rel="noreferrer" className="admin-quiet-button">View website ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / SITE CONTENT</p>
            <h1>Profile <em>studio.</em></h1>
            <p className="admin-page-description">Manage your professional identity and the content shown across the public portfolio, including the About, Experience and Services pages.</p>
          </div>
          <div className="admin-heading-stats">
            <div><strong>{experienceCount}</strong><span>ROLES</span></div>
            <div><strong>{content.education.length}</strong><span>EDUCATION</span></div>
            <div><strong>{content.skills.length}</strong><span>SKILLS</span></div>
          </div>
        </section>

        <DraftPublishControls hasUnsavedChanges={dirty} />

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <div className="admin-profile-workspace">
          <aside className="admin-profile-sidebar">
            <span className="admin-section-kicker">SITE CONTENT</span>
            <nav aria-label="Site content sections">
              {TABS.map((item, index) => (
                <button key={item.id} type="button" className={`admin-profile-tab${tab === item.id ? " is-active" : ""}`} onClick={() => setTab(item.id)}>
                  <span>{String(index + 1).padStart(2, "0")}</span>{item.label}<b>↗</b>
                </button>
              ))}
            </nav>
            <p className="admin-profile-sidebar-note">Changes remain in draft until you select Save changes.</p>
          </aside>

          <section className="admin-profile-editor">
            <div className="admin-profile-editor-heading">
              <div><span className="admin-section-kicker">EDIT CONTENT / {String(TABS.findIndex((item) => item.id === tab) + 1).padStart(2, "0")}</span><h2>{activeTab.label}<em>.</em></h2><p>{activeTab.note}</p></div>
              <span className={`admin-draft-state${dirty ? " is-dirty" : ""}`}>{dirty ? "UNSAVED CHANGES" : "ALL CHANGES SAVED"}</span>
            </div>

            {loading ? <div className="admin-loading">Loading site content…</div> : (
              <>
                {tab === "profile" ? (
                  <div className="admin-profile-form-grid">
                    <Field label="Full name" value={content.profile.fullName} onChange={(value) => updateProfile("fullName", value)} hint="Shown in the animated homepage heading. Keep at least two words for the split-name animation." />
                    <Field label="Professional title" value={content.profile.role} onChange={(value) => updateProfile("role", value)} />
                    <Field label="Experience label" value={content.profile.experienceLabel} onChange={(value) => updateProfile("experienceLabel", value)} />
                    <Field label="Location" value={content.profile.location} onChange={(value) => updateProfile("location", value)} />
                    <TextAreaField label="About biography" value={content.profile.bioParagraphs.join("\n\n")} onChange={(value) => updateProfile("bioParagraphs", value.split(/\n\s*\n/).map((line) => line.trim()).filter(Boolean))} rows={10} hint="Separate paragraphs with one blank line. These appear in the animated About section." />
                  </div>
                ) : null}

                {tab === "experience" ? (
                  <div className="admin-profile-entry-list">
                    <div className="admin-profile-list-toolbar"><p>Keep the newest role first. This information appears in the About terminal.</p><button type="button" className="admin-add-button" onClick={addExperience}>+ Add role</button></div>
                    {content.experience.map((entry, index) => (
                      <article className="admin-profile-entry" key={entry.id}>
                        <div className="admin-profile-entry-heading"><span>ROLE {String(index + 1).padStart(2, "0")}</span><div className="admin-profile-entry-actions"><button type="button" aria-label="Move role up" disabled={index === 0} onClick={() => moveExperience(index, -1)}>↑</button><button type="button" aria-label="Move role down" disabled={index === content.experience.length - 1} onClick={() => moveExperience(index, 1)}>↓</button><button type="button" className="admin-text-danger" onClick={() => { setContent((current) => ({ ...current, experience: current.experience.filter((_, i) => i !== index) })); setDirty(true); }}>Remove</button></div></div>
                        <div className="admin-profile-form-grid">
                          <Field label="Job title" value={entry.role} onChange={(value) => updateExperience(index, { role: value })} />
                          <Field label="Company" value={entry.company} onChange={(value) => updateExperience(index, { company: value })} />
                          <Field label="Period" value={entry.period} onChange={(value) => updateExperience(index, { period: value })} />
                          <TextAreaField label="Responsibilities and highlights" value={entry.highlights.join("\n")} onChange={(value) => updateExperience(index, { highlights: lines(value) })} rows={5} hint="One highlight per line. Saved for managing your career record." />
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}

                {tab === "education" ? (
                  <div className="admin-profile-entry-list">
                    <div className="admin-profile-list-toolbar"><p>Add qualifications in the order you want them represented.</p><button type="button" className="admin-add-button" onClick={addEducation}>+ Add education</button></div>
                    {content.education.map((entry, index) => (
                      <article className="admin-profile-entry" key={entry.id}>
                        <div className="admin-profile-entry-heading"><span>EDUCATION {String(index + 1).padStart(2, "0")}</span><div className="admin-profile-entry-actions"><button type="button" aria-label="Move education up" disabled={index === 0} onClick={() => moveEducation(index, -1)}>↑</button><button type="button" aria-label="Move education down" disabled={index === content.education.length - 1} onClick={() => moveEducation(index, 1)}>↓</button><button type="button" className="admin-text-danger" onClick={() => { setContent((current) => ({ ...current, education: current.education.filter((_, i) => i !== index) })); setDirty(true); }}>Remove</button></div></div>
                        <div className="admin-profile-form-grid">
                          <Field label="Qualification" value={entry.qualification} onChange={(value) => updateEducation(index, { qualification: value })} />
                          <Field label="Institution / Board" value={entry.institution} onChange={(value) => updateEducation(index, { institution: value })} />
                          <Field label="Affiliation / University" value={entry.affiliation} onChange={(value) => updateEducation(index, { affiliation: value })} />
                          <Field label="Period" value={entry.period} onChange={(value) => updateEducation(index, { period: value })} />
                          <Field label="Result" value={entry.result} onChange={(value) => updateEducation(index, { result: value })} />
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}

                {tab === "skills" ? (
                  <div className="admin-profile-form-grid">
                    <TextAreaField label="Technology and skill tags" value={content.skills.join("\n")} onChange={(value) => { setContent((current) => ({ ...current, skills: lines(value) })); setDirty(true); }} rows={20} hint="One skill per line. These populate the draggable technology field on the public Skills section. Keep entries concise." />
                  </div>
                ) : null}

                {tab === "disciplines" ? (
                  <div className="admin-profile-entry-list">
                    <div className="admin-profile-list-toolbar"><p>These cards appear in the What I Build section.</p><button type="button" className="admin-add-button" onClick={addDiscipline}>+ Add card</button></div>
                    {content.disciplines.map((entry, index) => (
                      <article className="admin-profile-entry" key={entry.id}>
                        <div className="admin-profile-entry-heading"><span>DISCIPLINE {String(index + 1).padStart(2, "0")}</span><div className="admin-profile-entry-actions"><button type="button" aria-label="Move discipline up" disabled={index === 0} onClick={() => moveDiscipline(index, -1)}>↑</button><button type="button" aria-label="Move discipline down" disabled={index === content.disciplines.length - 1} onClick={() => moveDiscipline(index, 1)}>↓</button><button type="button" className="admin-text-danger" onClick={() => { setContent((current) => ({ ...current, disciplines: current.disciplines.filter((_, i) => i !== index) })); setDirty(true); }}>Remove</button></div></div>
                        <div className="admin-profile-form-grid">
                          <Field label="Card title" value={entry.title} onChange={(value) => updateDiscipline(index, { title: value, id: slugify(value, entry.id) })} />
                          <Field label="Status label" value={entry.status} onChange={(value) => updateDiscipline(index, { status: value })} />
                          <TextAreaField label="Description" value={entry.description} onChange={(value) => updateDiscipline(index, { description: value })} rows={4} />
                          <TextAreaField label="Tags" value={entry.tags.join("\n")} onChange={(value) => updateDiscipline(index, { tags: lines(value) })} rows={3} hint="One tag per line." />
                          <TextAreaField label="Process steps" value={entry.steps.join("\n")} onChange={(value) => updateDiscipline(index, { steps: lines(value).map((item) => item.toUpperCase()) })} rows={3} hint="One short step per line, at least two." />
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}

                {tab === "contact" ? (
                  <div className="admin-profile-form-grid">
                    <Field label="Section heading" value={content.contact.heading} onChange={(value) => updateContact("heading", value)} />
                    <Field label="Email address" value={content.contact.email} onChange={(value) => updateContact("email", value)} type="email" />
                    <Field label="Phone number" value={content.contact.phone} onChange={(value) => updateContact("phone", value)} />
                    <Field label="GitHub URL" value={content.contact.github} onChange={(value) => updateContact("github", value)} />
                    <Field label="LinkedIn URL" value={content.contact.linkedin} onChange={(value) => updateContact("linkedin", value)} />
                    <Field label="Resume public path" value={content.contact.resumePath} onChange={(value) => updateContact("resumePath", value)} hint="Example: /assets/Aman_Kumar_Resume.pdf" />
                    <TextAreaField label="Contact introduction" value={content.contact.message} onChange={(value) => updateContact("message", value)} rows={4} />
                    <div className="admin-profile-subheading"><span className="admin-section-kicker">CONTACT BUTTON LABELS</span></div>
                    <Field label="Email button" value={content.contact.emailLabel} onChange={(value) => updateContact("emailLabel", value)} />
                    <Field label="Phone button" value={content.contact.phoneLabel} onChange={(value) => updateContact("phoneLabel", value)} />
                    <Field label="GitHub button" value={content.contact.githubLabel} onChange={(value) => updateContact("githubLabel", value)} />
                    <Field label="LinkedIn button" value={content.contact.linkedinLabel} onChange={(value) => updateContact("linkedinLabel", value)} />
                    <Field label="Resume button" value={content.contact.resumeLabel} onChange={(value) => updateContact("resumeLabel", value)} />
                  </div>
                ) : null}
              </>
            )}

            <div className="admin-profile-savebar">
              <span>{dirty ? "You have unsaved content changes." : "Your latest saved content is live on the public portfolio."}</span>
              <button type="button" className="admin-primary-button" disabled={loading || saving || !dirty} onClick={() => void save()}>{saving ? "Saving changes…" : "Save changes"}<span>↗</span></button>
            </div>
          </section>
        </div>
        <p className="admin-storage-note"><span>LOCAL CONTENT STORAGE</span> Profile edits are staged in <code>data/drafts/site-content.json</code> and become public after global publishing. Back up <code>data/</code> and <code>public/uploads/</code>.</p>
      </div>
    </main>
  );
}
