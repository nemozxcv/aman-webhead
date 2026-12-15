"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import DraftPublishControls from "@/components/admin/DraftPublishControls";
import { DEFAULT_SITE_CONTENT } from "@/lib/site-content-defaults";
import type {
  BuilderSpacingKey,
  ContactContent,
  DisciplineEntry,
  PageBuilderCopy,
  SiteContent,
  SiteProfile,
} from "@/lib/site-content-types";

type Notice = { type: "success" | "error"; message: string } | null;
const EDITOR_MESSAGE_CHANNEL = "amanwebhead-visual-editor";
type Device = "desktop" | "tablet" | "mobile";
type Tab = "content" | "layout";
type CopyGroup = keyof PageBuilderCopy;
type Target = { id: string; label: string; help: string };
type Section = {
  id: string;
  label: string;
  short: string;
  description: string;
  symbol: string;
  targets: Target[];
};

const SECTIONS: Section[] = [
  {
    id: "hero", label: "Hero", short: "Your opening section", description: "Edit the first thing visitors see: your name, introduction, role and buttons.", symbol: "✳",
    targets: [
      { id: "hero.section", label: "Entire hero section", help: "The complete opening area, including text and 3D laptop." },
      { id: "hero.column.content", label: "Text column", help: "The left-hand content area." },
      { id: "hero.column.visual", label: "Laptop / visual column", help: "The right-hand 3D laptop area." },
      { id: "hero.element.heading", label: "Your name", help: "The large animated name heading." },
      { id: "hero.element.tagline", label: "Introduction text", help: "The highlighted opening sentence." },
      { id: "hero.element.description", label: "Role and location", help: "Your professional title and location line." },
      { id: "hero.element.actions", label: "Hero buttons", help: "The three buttons below your introduction." },
    ],
  },
  {
    id: "projects", label: "Selected work", short: "Project showcase", description: "Change the section heading and adjust the project showcase layout. Edit individual projects in Project Manager.", symbol: "▧",
    targets: [
      { id: "projects.section", label: "Entire project section", help: "The full pinned project showcase." },
      { id: "projects.column.header", label: "Heading area", help: "The small label and large Selected Work heading." },
      { id: "projects.element.heading", label: "Section heading", help: "The Selected Work title." },
    ],
  },
  {
    id: "disciplines", label: "What I build", short: "Capability cards", description: "Edit the section heading and the capability cards that explain your core services.", symbol: "▦",
    targets: [
      { id: "disciplines.section", label: "Entire section", help: "The complete capability section." },
      { id: "disciplines.element.heading", label: "Section heading", help: "The eyebrow, small label and main heading." },
      { id: "disciplines.column.grid", label: "Capability cards", help: "The grid containing your capability cards." },
    ],
  },
  {
    id: "skills", label: "Skills", short: "Technology stack", description: "Edit the skills heading, introduction and the technology names displayed in the interactive cloud.", symbol: "⌘",
    targets: [
      { id: "skills.section", label: "Entire skills section", help: "The complete interactive skills area." },
      { id: "skills.element.heading", label: "Section heading", help: "The eyebrow, meta label and main heading." },
      { id: "skills.element.description", label: "Supporting text", help: "The short paragraph above the skills cloud." },
    ],
  },
  {
    id: "about", label: "About", short: "Biography and profile", description: "Edit your biography and section heading. Experience and education records remain in Profile Manager.", symbol: "◎",
    targets: [
      { id: "about.section", label: "Entire About section", help: "The full biography and terminal area." },
      { id: "about.column.content", label: "Biography column", help: "The left-hand biography column." },
      { id: "about.column.terminal", label: "Experience terminal", help: "The animated terminal on the right." },
      { id: "about.element.heading", label: "Section heading", help: "The About heading." },
      { id: "about.element.bio", label: "Biography text", help: "The biography paragraphs." },
    ],
  },
  {
    id: "contact", label: "Contact", short: "Contact details and inquiry", description: "Edit the closing message, email, phone and social links shown to visitors.", symbol: "↗",
    targets: [
      { id: "contact.section", label: "Entire contact section", help: "The full contact section, including the inquiry form." },
      { id: "contact.column.content", label: "Content area", help: "The main contact content wrapper." },
      { id: "contact.element.heading", label: "Contact heading", help: "The large contact headline." },
      { id: "contact.element.message", label: "Contact message", help: "The text beneath the headline." },
      { id: "contact.element.actions", label: "Contact links", help: "Email, phone, social and resume links." },
    ],
  },
  {
    id: "footer", label: "Footer", short: "Closing section", description: "Edit the technology line and control spacing in the footer.", symbol: "⌄",
    targets: [
      { id: "footer.section", label: "Entire footer", help: "The complete footer area." },
      { id: "footer.column.row", label: "Footer content row", help: "The logo, location and technology line." },
      { id: "footer.element.stack", label: "Technology line", help: "The short technology list at the bottom of the page." },
    ],
  },
];

const SPACING_FIELDS: { key: BuilderSpacingKey; label: string; group: "margin" | "padding" | "gap" }[] = [
  { key: "marginTop", label: "Top", group: "margin" },
  { key: "marginRight", label: "Right", group: "margin" },
  { key: "marginBottom", label: "Bottom", group: "margin" },
  { key: "marginLeft", label: "Left", group: "margin" },
  { key: "paddingTop", label: "Top", group: "padding" },
  { key: "paddingRight", label: "Right", group: "padding" },
  { key: "paddingBottom", label: "Bottom", group: "padding" },
  { key: "paddingLeft", label: "Left", group: "padding" },
  { key: "gap", label: "Gap", group: "gap" },
  { key: "columnGap", label: "Column gap", group: "gap" },
  { key: "rowGap", label: "Row gap", group: "gap" },
];

const GROUP_LABELS: Record<CopyGroup, string> = {
  hero: "Hero introduction", projects: "Selected work heading", disciplines: "What I build heading",
  skills: "Skills heading", about: "About heading", footer: "Footer technology line",
};

function parseLines(value: string): string[] {
  return value.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
}
function parseParagraphs(value: string): string[] {
  return value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

function Field({ label, value, onChange, hint, multiline = false, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; hint?: string; multiline?: boolean; placeholder?: string;
}) {
  return (
    <label className="admin-field aw-editor-field">
      <span>{label}</span>
      {multiline ? (
        <textarea rows={4} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function EditorGroup({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="aw-editor-group">
      <div className="aw-editor-group-heading"><h3>{title}</h3>{description ? <p>{description}</p> : null}</div>
      <div className="aw-editor-fields">{children}</div>
    </section>
  );
}

export default function PageBuilderManager() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [sectionId, setSectionId] = useState("hero");
  const [tab, setTab] = useState<Tab>("content");
  const [targetId, setTargetId] = useState("hero.section");
  const [device, setDevice] = useState<Device>("desktop");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [previewDevice, setPreviewDevice] = useState<Device>("desktop");
  const [previewSyncStatus, setPreviewSyncStatus] = useState("Waiting for preview…");
  const [selectedPreviewLabel, setSelectedPreviewLabel] = useState("");
  const previewFrameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/site-content", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session has expired. Please sign in again.");
        }
        if (!response.ok) throw new Error(result.error || "Could not load website content.");
        return result.content as SiteContent;
      })
      .then((loaded) => { if (active) setContent(loaded); })
      .catch((error: unknown) => { if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load website content." }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!previewOpen) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== previewFrameRef.current?.contentWindow) return;
      const data = event.data as { channel?: string; type?: string; nodeId?: string; message?: string; revision?: number } | null;
      if (!data || data.channel !== EDITOR_MESSAGE_CHANNEL) return;
      if (data.type === "ready") {
        setPreviewReady(true);
        setPreviewError("");
        setPreviewSyncStatus("Live editing is ready");
        return;
      }
      if (data.type === "content-applied") {
        setPreviewSyncStatus("Preview updated live");
        return;
      }
      if (data.type === "content-update-error") {
        setPreviewSyncStatus(typeof data.message === "string" ? data.message : "Preview update failed");
        return;
      }
      if (data.type === "error") {
        setPreviewReady(false);
        setPreviewError(typeof data.message === "string" ? data.message : "The preview could not enter edit mode.");
        return;
      }
      if (data.type === "select" && typeof data.nodeId === "string") {
        const match = SECTIONS.flatMap((section) => section.targets.map((target) => ({ section, target })))
          .find((item) => item.target.id === data.nodeId);
        if (!match) return;
        setSectionId(match.section.id);
        setTargetId(match.target.id);
        setTab(data.nodeId.includes(".element.") ? "content" : "layout");
        setSelectedPreviewLabel(match.target.label);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [previewOpen]);

  useEffect(() => {
    if (!previewOpen || !previewReady) return;
    previewFrameRef.current?.contentWindow?.postMessage({
      channel: EDITOR_MESSAGE_CHANNEL,
      type: "select-node",
      nodeId: targetId,
    }, window.location.origin);
  }, [previewOpen, previewReady, targetId]);

  // Stream unsaved edits into the authenticated preview. Debouncing keeps
  // rapid typing smooth while still updating the canvas almost immediately.
  useEffect(() => {
    if (!previewOpen || !previewReady || loading) return;
    const frameWindow = previewFrameRef.current?.contentWindow;
    if (!frameWindow) return;

    setPreviewSyncStatus("Updating preview…");
    const timeout = window.setTimeout(() => {
      frameWindow.postMessage({
        channel: EDITOR_MESSAGE_CHANNEL,
        type: "content-update",
        content,
      }, window.location.origin);
    }, 90);

    return () => window.clearTimeout(timeout);
  }, [content, loading, previewOpen, previewReady]);

  const selectedSection = SECTIONS.find((item) => item.id === sectionId) ?? SECTIONS[0];
  const selectedTarget = selectedSection.targets.find((item) => item.id === targetId) ?? selectedSection.targets[0];
  const currentSpacing = content.pageBuilder.styles[targetId]?.[device] ?? {};

  function update(mutator: (current: SiteContent) => SiteContent) {
    setContent((current) => mutator(current));
    setDirty(true);
    setNotice(null);
  }
  function updateProfile<K extends keyof SiteProfile>(key: K, value: SiteProfile[K]) {
    update((current) => ({ ...current, profile: { ...current.profile, [key]: value } }));
  }
  function updateContact<K extends keyof ContactContent>(key: K, value: ContactContent[K]) {
    update((current) => ({ ...current, contact: { ...current.contact, [key]: value } }));
  }
  function updateCopy<K extends CopyGroup>(group: K, key: keyof PageBuilderCopy[K], value: string) {
    update((current) => ({
      ...current,
      pageBuilder: {
        ...current.pageBuilder,
        copy: {
          ...current.pageBuilder.copy,
          [group]: { ...current.pageBuilder.copy[group], [key]: value },
        },
      },
    }));
  }
  function updateDiscipline(index: number, key: keyof DisciplineEntry, value: string | string[]) {
    update((current) => ({
      ...current,
      disciplines: current.disciplines.map((entry, currentIndex) => currentIndex === index ? { ...entry, [key]: value } : entry),
    }));
  }
  function updateSpacing(key: BuilderSpacingKey, value: string) {
    update((current) => {
      const currentNode = current.pageBuilder.styles[targetId] ?? {};
      const currentDevice = { ...(currentNode[device] ?? {}) };
      if (value.trim()) currentDevice[key] = value.trim();
      else delete currentDevice[key];
      return {
        ...current,
        pageBuilder: {
          ...current.pageBuilder,
          styles: { ...current.pageBuilder.styles, [targetId]: { ...currentNode, [device]: currentDevice } },
        },
      };
    });
  }

  async function saveDraft() {
    setSaving(true); setNotice(null);
    try {
      const response = await fetch("/api/admin/site-content", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not save website changes.");
      setContent(result.content as SiteContent); setDirty(false);
      setNotice({ type: "success", message: "Changes saved as a draft. The live preview stays in sync." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save website changes." });
    } finally { setSaving(false); }
  }
  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }
  function selectSection(next: Section) {
    setSectionId(next.id); setTargetId(next.targets[0].id); setTab("content"); setSelectedPreviewLabel("");
  }

  const skillsText = useMemo(() => content.skills.join("\n"), [content.skills]);
  const biographyText = useMemo(() => content.profile.bioParagraphs.join("\n\n"), [content.profile.bioParagraphs]);

  function renderContentEditor() {
    if (sectionId === "hero") return (
      <>
        <EditorGroup title="Your identity" description="These fields control the large name and supporting line in the opening section.">
          <Field label="Your name" value={content.profile.fullName} onChange={(value) => updateProfile("fullName", value)} hint="Use first and last name for the animated heading." />
          <Field label="Professional title" value={content.profile.role} onChange={(value) => updateProfile("role", value)} />
          <Field label="Experience text" value={content.profile.experienceLabel} onChange={(value) => updateProfile("experienceLabel", value)} />
          <Field label="Location" value={content.profile.location} onChange={(value) => updateProfile("location", value)} />
        </EditorGroup>
        <EditorGroup title="Opening introduction" description="The phrases below appear in sequence in your hero paragraph.">
          <Field label="Opening words" value={content.pageBuilder.copy.hero.taglineLead} onChange={(value) => updateCopy("hero", "taglineLead", value)} />
          <Field label="Highlighted phrase 1" value={content.pageBuilder.copy.hero.taglineHighlightOne} onChange={(value) => updateCopy("hero", "taglineHighlightOne", value)} />
          <Field label="Highlighted phrase 2" value={content.pageBuilder.copy.hero.taglineHighlightTwo} onChange={(value) => updateCopy("hero", "taglineHighlightTwo", value)} />
          <Field label="Highlighted phrase 3" value={content.pageBuilder.copy.hero.taglineHighlightThree} onChange={(value) => updateCopy("hero", "taglineHighlightThree", value)} />
          <Field label="Closing words" value={content.pageBuilder.copy.hero.taglineTail} onChange={(value) => updateCopy("hero", "taglineTail", value)} />
        </EditorGroup>
        <EditorGroup title="Hero buttons">
          <Field label="Explore work button" value={content.pageBuilder.copy.hero.primaryCta} onChange={(value) => updateCopy("hero", "primaryCta", value)} />
          <Field label="LinkedIn button" value={content.pageBuilder.copy.hero.linkedinCta} onChange={(value) => updateCopy("hero", "linkedinCta", value)} />
          <Field label="Resume button" value={content.pageBuilder.copy.hero.resumeCta} onChange={(value) => updateCopy("hero", "resumeCta", value)} />
        </EditorGroup>
      </>
    );
    if (sectionId === "projects") return (
      <>
        <EditorGroup title="Selected work heading" description="These fields change the title above your project deck.">
          <Field label="Small label" value={content.pageBuilder.copy.projects.eyebrow} onChange={(value) => updateCopy("projects", "eyebrow", value)} />
          <Field label="Heading — first part" value={content.pageBuilder.copy.projects.headingLead} onChange={(value) => updateCopy("projects", "headingLead", value)} />
          <Field label="Heading — highlighted part" value={content.pageBuilder.copy.projects.headingAccent} onChange={(value) => updateCopy("projects", "headingAccent", value)} />
        </EditorGroup>
        <div className="aw-editor-link-card"><div><strong>Project cards, screenshots and videos</strong><p>Manage project titles, descriptions, technologies, order and media in the Projects area.</p></div><a href="/admin/projects" className="admin-save-button">Open Projects ↗</a></div>
      </>
    );
    if (sectionId === "disciplines") return (
      <>
        <EditorGroup title="Section heading">
          <Field label="Small label" value={content.pageBuilder.copy.disciplines.eyebrow} onChange={(value) => updateCopy("disciplines", "eyebrow", value)} />
          <Field label="Supporting label" value={content.pageBuilder.copy.disciplines.meta} onChange={(value) => updateCopy("disciplines", "meta", value)} />
          <Field label="Heading — first part" value={content.pageBuilder.copy.disciplines.headingLead} onChange={(value) => updateCopy("disciplines", "headingLead", value)} />
          <Field label="Heading — highlighted part" value={content.pageBuilder.copy.disciplines.headingAccent} onChange={(value) => updateCopy("disciplines", "headingAccent", value)} />
        </EditorGroup>
        <EditorGroup title="Capability cards" description="Edit the visible card title and description. Keep tags and steps on separate lines.">
          {content.disciplines.map((item, index) => (
            <div className="aw-editor-repeat-card" key={item.id}>
              <strong>Card {index + 1}</strong>
              <Field label="Card title" value={item.title} onChange={(value) => updateDiscipline(index, "title", value)} />
              <Field label="Card description" value={item.description} multiline onChange={(value) => updateDiscipline(index, "description", value)} />
              <Field label="Tags (one per line)" value={item.tags.join("\n")} multiline onChange={(value) => updateDiscipline(index, "tags", parseLines(value))} />
            </div>
          ))}
        </EditorGroup>
      </>
    );
    if (sectionId === "skills") return (
      <>
        <EditorGroup title="Skills section heading">
          <Field label="Small label" value={content.pageBuilder.copy.skills.eyebrow} onChange={(value) => updateCopy("skills", "eyebrow", value)} />
          <Field label="Supporting label" value={content.pageBuilder.copy.skills.meta} onChange={(value) => updateCopy("skills", "meta", value)} />
          <Field label="Heading — first part" value={content.pageBuilder.copy.skills.headingLead} onChange={(value) => updateCopy("skills", "headingLead", value)} />
          <Field label="Heading — highlighted part" value={content.pageBuilder.copy.skills.headingAccent} onChange={(value) => updateCopy("skills", "headingAccent", value)} />
          <Field label="Introduction" value={content.pageBuilder.copy.skills.description} multiline onChange={(value) => updateCopy("skills", "description", value)} />
        </EditorGroup>
        <EditorGroup title="Technology names" description="One skill per line. These are the labels shown in the interactive skills cloud.">
          <Field label="Skills" value={skillsText} multiline onChange={(value) => update((current) => ({ ...current, skills: parseLines(value) }))} hint={`${content.skills.length} skills currently listed.`} />
        </EditorGroup>
      </>
    );
    if (sectionId === "about") return (
      <>
        <EditorGroup title="About heading">
          <Field label="Small label" value={content.pageBuilder.copy.about.eyebrow} onChange={(value) => updateCopy("about", "eyebrow", value)} />
          <Field label="Heading — first part" value={content.pageBuilder.copy.about.headingLead} onChange={(value) => updateCopy("about", "headingLead", value)} />
          <Field label="Heading — highlighted part" value={content.pageBuilder.copy.about.headingAccent} onChange={(value) => updateCopy("about", "headingAccent", value)} />
        </EditorGroup>
        <EditorGroup title="Your biography" description="Separate paragraphs with a blank line.">
          <Field label="Biography" value={biographyText} multiline onChange={(value) => updateProfile("bioParagraphs", parseParagraphs(value))} />
        </EditorGroup>
        <div className="aw-editor-link-card"><div><strong>Experience and education</strong><p>Manage your work history, responsibilities, qualifications and institutions in Profile Manager.</p></div><a href="/admin/profile" className="admin-save-button">Open Profile ↗</a></div>
      </>
    );
    if (sectionId === "contact") return (
      <>
        <EditorGroup title="Contact message">
          <Field label="Main heading" value={content.contact.heading} onChange={(value) => updateContact("heading", value)} />
          <Field label="Supporting message" value={content.contact.message} multiline onChange={(value) => updateContact("message", value)} />
        </EditorGroup>
        <EditorGroup title="Your contact details">
          <Field label="Email address" value={content.contact.email} onChange={(value) => updateContact("email", value)} />
          <Field label="Phone / WhatsApp" value={content.contact.phone} onChange={(value) => updateContact("phone", value)} />
          <Field label="GitHub URL" value={content.contact.github} onChange={(value) => updateContact("github", value)} />
          <Field label="LinkedIn URL" value={content.contact.linkedin} onChange={(value) => updateContact("linkedin", value)} />
          <Field label="Resume file path" value={content.contact.resumePath} onChange={(value) => updateContact("resumePath", value)} hint="Example: /assets/Aman_Kumar_Resume.pdf" />
        </EditorGroup>
        <EditorGroup title="Button labels">
          <Field label="Email button" value={content.contact.emailLabel} onChange={(value) => updateContact("emailLabel", value)} />
          <Field label="Phone button" value={content.contact.phoneLabel} onChange={(value) => updateContact("phoneLabel", value)} />
          <Field label="GitHub button" value={content.contact.githubLabel} onChange={(value) => updateContact("githubLabel", value)} />
          <Field label="LinkedIn button" value={content.contact.linkedinLabel} onChange={(value) => updateContact("linkedinLabel", value)} />
          <Field label="Resume button" value={content.contact.resumeLabel} onChange={(value) => updateContact("resumeLabel", value)} />
        </EditorGroup>
      </>
    );
    return (
      <EditorGroup title="Footer content" description="The technology line appears in the bottom-right area of the footer.">
        <Field label="Technology line" value={content.pageBuilder.copy.footer.stackLine} onChange={(value) => updateCopy("footer", "stackLine", value)} />
      </EditorGroup>
    );
  }

  async function clearBreakpoint() {
    for (const field of SPACING_FIELDS) updateSpacing(field.key, "");
  }

  return (
    <main className="admin-dashboard admin-page-builder-page aw-website-editor">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> WEBSITE EDITOR</div>
        <nav className="admin-topbar-actions" aria-label="Admin navigation">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/media" className="admin-quiet-button">Media</a>
          <a href="/admin/profile" className="admin-quiet-button">Profile</a>
          <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </nav>
      </header>

      <div className="admin-main-wrap admin-builder-main aw-editor-main">
        <div className="admin-page-heading aw-editor-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / EDIT WEBSITE</p>
            <h1>Edit your <em>website.</em></h1>
            <p className="admin-page-description">Choose a section, change its content or adjust its spacing. You don't need to understand the page structure to make edits.</p>
          </div>
          <div className="admin-builder-heading-actions">
            <button type="button" className={`admin-quiet-button aw-editor-live-toggle${previewOpen ? " is-active" : ""}`} onClick={() => { setPreviewOpen((open) => !open); setPreviewReady(false); setPreviewError(""); }}>
              {previewOpen ? "Hide live preview" : "Live preview & click to edit"}
            </button>
            <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview ↗</a>
            <button type="button" className="admin-save-button" onClick={saveDraft} disabled={saving || loading || !dirty}>{saving ? "Saving…" : "Save changes"}</button>
          </div>
        </div>

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.message}</div> : null}
        <DraftPublishControls hasUnsavedChanges={dirty} />

        <div className={`aw-editor-workspace${previewOpen ? " has-live-preview" : ""}`}>
          <aside className="aw-editor-sections">
            <div className="aw-editor-side-heading"><span className="admin-section-kicker">YOUR HOMEPAGE</span><strong>Choose a section</strong><p>Select the part of the website you want to change.</p></div>
            <div className="aw-editor-section-list">
              {SECTIONS.map((section) => (
                <button type="button" key={section.id} className={`aw-editor-section-button${sectionId === section.id ? " is-active" : ""}`} onClick={() => selectSection(section)}>
                  <span className="aw-editor-section-symbol">{section.symbol}</span>
                  <span className="aw-editor-section-copy"><strong>{section.label}</strong><small>{section.short}</small></span>
                  <span className="aw-editor-section-arrow">›</span>
                </button>
              ))}
            </div>
            <div className="aw-editor-help-card"><strong>Need to edit project images?</strong><p>Open Projects to manage project cards, screenshots and videos.</p><a href="/admin/projects">Open Projects ↗</a></div>
          </aside>

          {previewOpen ? (
            <section className="aw-live-preview-panel" aria-label="Live website preview">
              <header className="aw-live-preview-header">
                <div>
                  <strong>Live website preview</strong>
                  <small>{previewReady ? `${selectedPreviewLabel ? `Selected: ${selectedPreviewLabel} · ` : ""}${previewSyncStatus}` : (previewError || "Connecting to your secure draft preview…")}</small>
                </div>
                <button type="button" className="admin-quiet-button" onClick={() => { setPreviewOpen(false); setPreviewReady(false); }}>Close</button>
              </header>
              <div className="aw-live-preview-toolbar">
                {(["desktop", "tablet", "mobile"] as Device[]).map((item) => (
                  <button type="button" key={item} className={previewDevice === item ? "is-active" : ""} onClick={() => setPreviewDevice(item)}>
                    {item === "desktop" ? "Desktop" : item === "tablet" ? "Tablet" : "Mobile"}
                  </button>
                ))}
                <span className={`aw-live-preview-status${previewReady ? " is-ready" : ""}`}><i />{previewReady ? "Connected · Live" : "Connecting"}</span>
              </div>
              <div className={`aw-live-preview-viewport is-${previewDevice}`}>
                <iframe
                  ref={previewFrameRef}
                  src="/?preview=1&builder=1"
                  title="AmanWebHead live draft preview — click an outlined area to select it"
                  onLoad={() => {
                    setPreviewReady(false);
                    setPreviewError("");
                    window.setTimeout(() => previewFrameRef.current?.contentWindow?.postMessage({ channel: EDITOR_MESSAGE_CHANNEL, type: "ping" }, window.location.origin), 300);
                  }}
                />
              </div>
              <p className="aw-live-preview-help">Click an outlined section, column or element to select it. Content and spacing edits appear here as you type; save to keep them as a draft, then publish when ready.</p>
            </section>
          ) : null}

          <section className="aw-editor-panel">
            <header className="aw-editor-panel-heading">
              <div><span className="admin-section-kicker">EDIT SECTION</span><h2>{selectedSection.label}</h2><p>{selectedPreviewLabel ? `Selected from preview: ${selectedPreviewLabel}. ` : ""}{selectedSection.description}</p></div>
              <span className="aw-editor-section-number">{String(SECTIONS.findIndex((item) => item.id === sectionId) + 1).padStart(2, "0")} / {String(SECTIONS.length).padStart(2, "0")}</span>
            </header>

            <div className="aw-editor-tabs" role="tablist" aria-label="Editing options">
              <button type="button" role="tab" aria-selected={tab === "content"} className={tab === "content" ? "is-active" : ""} onClick={() => setTab("content")}><span>✎</span> Edit content</button>
              <button type="button" role="tab" aria-selected={tab === "layout"} className={tab === "layout" ? "is-active" : ""} onClick={() => setTab("layout")}><span>▤</span> Spacing & layout</button>
            </div>

            {loading ? <div className="admin-loading">Loading website content…</div> : null}

            {!loading && tab === "content" ? (
              <div className="aw-editor-content">
                <div className="aw-editor-step-note"><span>1</span><p><strong>Change what visitors read.</strong> Edit the fields below. Your changes are saved privately as a draft.</p></div>
                {renderContentEditor()}
                <div className="aw-editor-bottom-actions"><button type="button" className="admin-save-button" onClick={saveDraft} disabled={saving || !dirty}>{saving ? "Saving…" : "Save content changes"}</button></div>
              </div>
            ) : null}

            {!loading && tab === "layout" ? (
              <div className="aw-editor-layout">
                <div className="aw-editor-step-note"><span>1</span><p><strong>Choose what you want to space.</strong> Start with the whole section. You can also adjust its columns or individual text and buttons.</p></div>
                <label className="admin-field aw-editor-field aw-editor-target-select"><span>Apply spacing to</span><select value={targetId} onChange={(event) => setTargetId(event.target.value)}>{selectedSection.targets.map((target) => <option value={target.id} key={target.id}>{target.label}</option>)}</select><small>{selectedTarget.help}</small></label>
                <div className="aw-editor-device-row"><div><strong>Screen size</strong><small>Set different spacing for each device.</small></div><div className="admin-builder-device-switch" role="group" aria-label="Screen size">{(["desktop", "tablet", "mobile"] as Device[]).map((item) => <button type="button" key={item} className={device === item ? "is-active" : ""} onClick={() => setDevice(item)}>{item === "desktop" ? "Desktop" : item === "tablet" ? "Tablet" : "Mobile"}</button>)}</div></div>
                <div className="aw-editor-box-grid">
                  {(["margin", "padding"] as const).map((group) => (
                    <section className="aw-editor-box-card" key={group}>
                      <div className="aw-editor-box-heading"><strong>{group === "margin" ? "Margin" : "Padding"}</strong><small>{group === "margin" ? "Space outside the selected area" : "Space inside the selected area"}</small></div>
                      <div className="aw-editor-box-diagram">
                        <div className="aw-editor-box-label">{group === "margin" ? "OUTSIDE" : "INSIDE"}</div>
                        {(["Top", "Right", "Bottom", "Left"] as const).map((side) => {
                          const key = `${group}${side}` as BuilderSpacingKey;
                          return <label key={key} className={`aw-editor-side-input aw-editor-side-${side.toLowerCase()}`}><span>{side}</span><input value={String(currentSpacing[key] ?? "")} placeholder="0" onChange={(event) => updateSpacing(key, event.target.value)} aria-label={`${group} ${side.toLowerCase()}`} /></label>;
                        })}
                        <div className="aw-editor-box-center">{group === "margin" ? "ELEMENT" : "CONTENT"}</div>
                      </div>
                      <p className="aw-editor-unit-help">Use <code>24px</code>, <code>1.5rem</code>, <code>5%</code> or <code>0</code>.</p>
                    </section>
                  ))}
                </div>
                <section className="aw-editor-gap-card"><div><strong>Space between items</strong><small>Useful for columns, buttons and card grids.</small></div><div className="aw-editor-gap-fields">{SPACING_FIELDS.filter((field) => field.group === "gap").map((field) => <Field key={field.key} label={field.label} value={String(currentSpacing[field.key] ?? "")} onChange={(value) => updateSpacing(field.key, value)} placeholder="e.g. 24px" />)}</div></section>
                <div className="aw-editor-layout-footer"><p>Blank values use the original design spacing. Change a few pixels at a time and preview on desktop, tablet and mobile.</p><button type="button" className="admin-quiet-button" onClick={() => void clearBreakpoint()}>Reset this screen size</button></div>
                <div className="aw-editor-bottom-actions"><button type="button" className="admin-save-button" onClick={saveDraft} disabled={saving || !dirty}>{saving ? "Saving…" : "Save layout changes"}</button></div>
              </div>
            ) : null}
          </section>
        </div>

        <div className="aw-editor-footer-note"><strong>How publishing works</strong><p>Save your edits first. Then use Preview website to review your draft. When everything looks right, click Publish all changes in the publishing panel above.</p></div>
      </div>
    </main>
  );
}
