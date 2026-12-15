"use client";

import { useEffect, useMemo, useState } from "react";
import DraftPublishControls from "@/components/admin/DraftPublishControls";
import ProjectMediaPicker from "@/components/admin/ProjectMediaPicker";
import type { ProjectContent, ProjectLink, ProjectMedia, ProjectLayoutPreset } from "@/lib/project-types";
import { PROJECT_TEMPLATES, createProjectFromTemplate, type ProjectTemplateId } from "@/lib/project-templates";

type Notice = { type: "success" | "error"; message: string } | null;
type ProjectFilter = "all" | "published" | "draft" | "featured";



const lines = (value: string) => value.split("\n").map((item) => item.trim()).filter(Boolean);
const commaList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const formatLinks = (links: ProjectLink[]) =>
  links.map((link) => `${link.label} | ${link.href}${link.demo ? " | demo" : ""}`).join("\n");

function parseLinks(value: string): ProjectLink[] {
  return lines(value).map((line) => {
    const [label, href, type] = line.split("|").map((part) => part.trim());
    return { label: label || "Visit Website", href: href || "", ...(type?.toLowerCase() === "demo" ? { demo: true } : {}) };
  });
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "new-project";
}

export default function AdminDashboard() {
  const [projects, setProjects] = useState<ProjectContent[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<ProjectContent | null>(null);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("all");
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/projects", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your session has expired.");
        }
        if (!response.ok) throw new Error(result.error || "Unable to load projects.");
        return result.projects as ProjectContent[];
      })
      .then((loaded) => {
        if (!active) return;
        setProjects(loaded);
        setSelectedId(loaded[0]?.id ?? "");
        setDraft(loaded[0] ?? null);
      })
      .catch((error: unknown) => {
        if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Unable to load projects." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const selectedIndex = projects.findIndex((project) => project.id === selectedId);
  const selectedProject = projects[selectedIndex];
  const selectedGroup = selectedProject
    ? projects.filter((project) => project.featured === selectedProject.featured)
    : [];
  const selectedGroupIndex = selectedGroup.findIndex((project) => project.id === selectedId);
  const featuredCount = projects.filter((project) => project.featured).length;
  const filteredProjects = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesFilter = projectFilter === "all" ||
        (projectFilter === "published" && project.published) ||
        (projectFilter === "draft" && !project.published) ||
        (projectFilter === "featured" && project.featured);
      const matchesSearch = !needle ||
        [project.title, project.subtitle, project.tags.join(" "), project.tech].join(" ").toLowerCase().includes(needle);
      return matchesFilter && matchesSearch;
    });
  }, [projects, search, projectFilter]);

  const selectedBulkProjects = projects.filter((project) => selectedBulkIds.includes(project.id));
  const selectedDeletableCount = selectedBulkProjects.filter((project) => !project.featured).length;

  function selectProject(project: ProjectContent) {
    setSelectedId(project.id);
    setDraft(project);
    setNotice(null);
  }

  function updateDraft<K extends keyof ProjectContent>(key: K, value: ProjectContent[K]) {
    if (!draft) return;
    const previousId = draft.id;
    const updated = {
      ...draft,
      [key]: value,
      ...(key === "featured" && value === true ? { published: true } : {}),
    } as ProjectContent;
    setDraft(updated);
    setProjects((current) => current.map((project) => project.id === previousId ? updated : project));
    if (key === "id") setSelectedId(updated.id);
    setDirty(true);
    setNotice(null);
  }

  function updateText(key: "proofPoints" | "images" | "imageAlts" | "pipeline", value: string) {
    updateDraft(key, lines(value));
  }

  function updateProjectUrl(value: string) {
    if (!draft) return;
    const updated: ProjectContent = {
      ...draft,
      github: value,
      links: draft.links.length
        ? draft.links.map((link, index) => index === 0 ? { ...link, href: value } : link)
        : [{ label: "Visit Website", href: value, demo: true }],
    };
    setDraft(updated);
    setProjects((current) => current.map((project) => project.id === draft.id ? updated : project));
    setDirty(true);
    setNotice(null);
  }

  function addProject(templateId: ProjectTemplateId = "blank") {
    if (projects.length >= 60) {
      setNotice({ type: "error", message: "The project library limit is 60 items. Delete an unused project before adding another." });
      return;
    }
    const template = PROJECT_TEMPLATES.find((item) => item.id === templateId) ?? PROJECT_TEMPLATES[0];
    const base = slugify(template.preset.title);
    let id = base;
    let suffix = 2;
    while (projects.some((project) => project.id === id)) id = `${base}-${suffix++}`;
    const project = createProjectFromTemplate(templateId, id);
    setProjects((current) => [...current, project]);
    setSelectedId(id);
    setDraft(project);
    setShowTemplateMenu(false);
    setDirty(true);
    setNotice({ type: "success", message: `${template.label} added. Complete its details, then save it as a draft.` });
  }

  function duplicateProject() {
    if (!draft) return;
    if (projects.length >= 60) {
      setNotice({ type: "error", message: "The project library limit is 60 items. Delete an unused project before duplicating." });
      return;
    }
    const base = `${slugify(draft.id)}-copy`;
    let id = base;
    let suffix = 2;
    while (projects.some((project) => project.id === id)) id = `${base}-${suffix++}`;
    const duplicate: ProjectContent = {
      ...draft,
      id,
      title: `${draft.title} (Copy)`.slice(0, 90),
      proofPoints: [...draft.proofPoints],
      tags: [...draft.tags],
      links: draft.links.map((link) => ({ ...link })),
      images: [...draft.images],
      imageAlts: [...draft.imageAlts],
      media: draft.media?.map((item) => ({ ...item })),
      pipeline: [...draft.pipeline],
      featured: false,
      published: false,
    };
    setProjects((current) => [...current, duplicate]);
    setSelectedId(id);
    setDraft(duplicate);
    setDirty(true);
    setNotice({ type: "success", message: "Project duplicated as an unpublished draft. Update its copy, links and media before publishing." });
  }

  function reorderProjects(draggedId: string, targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    const dragged = projects.find((project) => project.id === draggedId);
    const target = projects.find((project) => project.id === targetId);
    if (!dragged || !target) return;
    if (dragged.featured !== target.featured) {
      setNotice({ type: "error", message: "Reorder projects within the same group. Featured slots must remain separate from additional projects." });
      return;
    }
    const group = projects.filter((project) => project.featured === dragged.featured);
    const from = group.findIndex((project) => project.id === draggedId);
    const to = group.findIndex((project) => project.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = [...group];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    const featured = dragged.featured ? reordered : projects.filter((project) => project.featured);
    const secondary = dragged.featured ? projects.filter((project) => !project.featured) : reordered;
    setProjects([...featured, ...secondary]);
    setDraft((current) => current ? [...featured, ...secondary].find((project) => project.id === current.id) ?? current : current);
    setDirty(true);
    setNotice({ type: "success", message: "Project order updated. Save changes, then publish when ready." });
  }

  function removeProject() {
    if (!draft) return;
    if (draft.featured) {
      setNotice({ type: "error", message: "A featured project cannot be deleted. First replace it with another featured project." });
      return;
    }
    if (!window.confirm(`Delete “${draft.title}”? This removes it from the portfolio content file.`)) return;
    const next = projects.filter((project) => project.id !== draft.id);
    setProjects(next);
    setDraft(next[0] ?? null);
    setSelectedId(next[0]?.id ?? "");
    setDirty(true);
    setNotice({ type: "success", message: "Project removed from the draft. Select Save all changes to persist the deletion." });
  }

  function moveProject(direction: -1 | 1) {
    if (!selectedProject || selectedGroupIndex < 0) return;
    const targetIndex = selectedGroupIndex + direction;
    if (targetIndex < 0 || targetIndex >= selectedGroup.length) return;
    const reorderedGroup = [...selectedGroup];
    [reorderedGroup[selectedGroupIndex], reorderedGroup[targetIndex]] = [
      reorderedGroup[targetIndex],
      reorderedGroup[selectedGroupIndex],
    ];
    const featured = selectedProject.featured ? reorderedGroup : projects.filter((project) => project.featured);
    const secondary = selectedProject.featured ? projects.filter((project) => !project.featured) : reorderedGroup;
    setProjects([...featured, ...secondary]);
    setDirty(true);
  }


  function toggleBulkSelection(id: string, checked: boolean) {
    setSelectedBulkIds((current) => checked ? [...new Set([...current, id])] : current.filter((item) => item !== id));
  }

  function selectVisibleProjects() {
    setSelectedBulkIds((current) => [...new Set([...current, ...filteredProjects.map((project) => project.id)])]);
  }

  function bulkSetPublished(published: boolean) {
    if (!selectedBulkProjects.length) return;
    const ids = new Set(selectedBulkIds);
    const next = projects.map((project) => ids.has(project.id)
      ? { ...project, published: project.featured ? true : published }
      : project);
    const changed = selectedBulkProjects.filter((project) => project.published !== (project.featured ? true : published)).length;
    setProjects(next);
    setDraft((current) => current ? next.find((project) => project.id === current.id) ?? current : current);
    setDirty(true);
    setSelectedBulkIds([]);
    setNotice({ type: "success", message: published
      ? `${changed} project(s) marked for publishing. Save changes, then use Publish all changes when ready.`
      : `${changed} non-featured project(s) moved to drafts. Featured projects remain published.` });
  }

  function bulkDeleteProjects() {
    const deletable = selectedBulkProjects.filter((project) => !project.featured);
    if (!deletable.length) {
      setNotice({ type: "error", message: "Featured projects are protected. Select one or more non-featured projects to delete." });
      return;
    }
    const names = deletable.slice(0, 4).map((project) => project.title).join(", ");
    const suffix = deletable.length > 4 ? ` and ${deletable.length - 4} more` : "";
    if (!window.confirm(`Remove ${deletable.length} project(s) from the draft: ${names}${suffix}? This will not change the public site until you publish.`)) return;
    const removeIds = new Set(deletable.map((project) => project.id));
    const next = projects.filter((project) => !removeIds.has(project.id));
    setProjects(next);
    if (draft && removeIds.has(draft.id)) {
      const replacement = next[0] ?? null;
      setDraft(replacement);
      setSelectedId(replacement?.id ?? "");
    }
    setDirty(true);
    setSelectedBulkIds([]);
    setNotice({ type: "success", message: `${deletable.length} project(s) removed from the draft. Save changes, then publish when ready.` });
  }

  function projectMediaItems(project: ProjectContent): ProjectMedia[] {
    if (project.media !== undefined) return project.media;
    return project.images.map((src, index) => ({
      id: `legacy-${project.id}-${index}`,
      type: "image",
      src,
      alt: project.imageAlts[index] ?? project.title,
    }));
  }

  async function saveAll() {
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not save project changes.");
      setProjects(result.projects);
      const current = result.projects.find((project: ProjectContent) => project.id === selectedId) ?? result.projects[0] ?? null;
      setDraft(current);
      setSelectedId(current?.id ?? "");
      setDirty(false);
      setNotice({ type: "success", message: "Project changes saved as drafts. Publish all changes when ready." });
      window.dispatchEvent(new Event("amanwebhead:drafts-saved"));
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save project changes." });
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  const projectUrl = draft?.github ?? "";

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
          <a href="/admin/services" className="admin-quiet-button">Service pages</a><a href="/admin/settings" className="admin-quiet-button">Website settings</a>
          <a href="/admin/backups" className="admin-quiet-button">Backups</a>
          <a href="/?preview=1" target="_blank" rel="noreferrer" className="admin-quiet-button">Preview drafts ↗</a>
          <a href="/" target="_blank" rel="noreferrer" className="admin-quiet-button">View website ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / CONTENT</p>
            <h1>Project <em>studio.</em></h1>
            <p className="admin-page-description">Manage the work presented on your portfolio. Changes are stored in your local project.</p>
          </div>
          <div className="admin-heading-stats">
            <div><strong>{projects.length}</strong><span>PROJECTS</span></div>
            <div><strong>{featuredCount}/3</strong><span>FEATURED SLOTS</span></div>
            <div><strong>{projects.filter((project) => project.published).length}</strong><span>PUBLISHED</span></div>
          </div>
        </section>

        <DraftPublishControls hasUnsavedChanges={dirty} />

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <div className="admin-workspace">
          <aside className="admin-project-sidebar">
            <div className="admin-sidebar-heading">
              <div><span className="admin-section-kicker">CONTENT LIBRARY</span><h2>Your projects</h2></div>
              <button type="button" className="admin-add-button" onClick={() => setShowTemplateMenu((open) => !open)} aria-label="Choose project template" aria-expanded={showTemplateMenu}>+</button>
            </div>
            {showTemplateMenu ? (
              <div className="admin-template-menu">
                <div className="admin-template-menu-heading"><strong>Start with a template</strong><button type="button" onClick={() => setShowTemplateMenu(false)} aria-label="Close templates">×</button></div>
                <div className="admin-template-grid">
                  {PROJECT_TEMPLATES.map((template) => (
                    <button type="button" key={template.id} className="admin-template-option" onClick={() => addProject(template.id)}>
                      <strong>{template.label}</strong><small>{template.description}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <label className="admin-search">
              <span aria-hidden="true">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a project" />
            </label>
            <div className="admin-project-filter-row" role="group" aria-label="Filter projects">
              {(["all", "published", "draft", "featured"] as ProjectFilter[]).map((filter) => (
                <button key={filter} type="button" className={projectFilter === filter ? "is-active" : ""} onClick={() => setProjectFilter(filter)}>
                  {filter === "all" ? "All" : filter === "published" ? "Published" : filter === "draft" ? "Drafts" : "Featured"}
                </button>
              ))}
            </div>
            <div className="admin-bulk-toolbar">
              <button type="button" className="admin-bulk-select" onClick={selectVisibleProjects} disabled={!filteredProjects.length}>Select visible</button>
              <button type="button" className="admin-bulk-select" onClick={() => setSelectedBulkIds([])} disabled={!selectedBulkIds.length}>Clear</button>
              {selectedBulkIds.length ? <span className="admin-bulk-count">{selectedBulkProjects.length} selected</span> : null}
              <div className="admin-bulk-actions">
                <button type="button" className="admin-quiet-button" onClick={() => bulkSetPublished(true)} disabled={!selectedBulkIds.length}>Publish</button>
                <button type="button" className="admin-quiet-button" onClick={() => bulkSetPublished(false)} disabled={!selectedBulkIds.length}>Move to drafts</button>
                <button type="button" className="admin-delete-button" onClick={bulkDeleteProjects} disabled={!selectedDeletableCount}>Delete ({selectedDeletableCount})</button>
              </div>
            </div>
            {loading ? <div className="admin-loading">Loading project library…</div> : (
              <div className="admin-project-list">
                {filteredProjects.map((project) => (
                  <div
                    className={`admin-project-entry${draggedProjectId === project.id ? " is-dragging" : ""}`}
                    key={project.id}
                    draggable
                    onDragStart={(event) => { setDraggedProjectId(project.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", project.id); }}
                    onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
                    onDrop={(event) => { event.preventDefault(); const sourceId = event.dataTransfer.getData("text/plain") || draggedProjectId; if (sourceId) reorderProjects(sourceId, project.id); setDraggedProjectId(null); }}
                    onDragEnd={() => setDraggedProjectId(null)}
                  >
                    <input
                      className="admin-project-select"
                      type="checkbox"
                      checked={selectedBulkIds.includes(project.id)}
                      onChange={(event) => toggleBulkSelection(project.id, event.target.checked)}
                      aria-label={`Select ${project.title}`}
                    />
                    <button
                      type="button"
                      className={`admin-project-item${selectedId === project.id ? " is-active" : ""}`}
                      onClick={() => selectProject(project)}
                    >
                      <span className="admin-project-index">{String(projects.findIndex((item) => item.id === project.id) + 1).padStart(2, "0")}</span>
                      <span className="admin-project-item-copy"><strong>{project.title}</strong><small>{project.subtitle}</small></span>
                      <span className={`admin-status-dot${project.published ? " is-published" : ""}`} title={project.published ? "Published" : "Draft"} />
                    </button>
                  </div>
                ))}
                {filteredProjects.length === 0 ? <p className="admin-empty">No projects match that search.</p> : null}
              </div>
            )}
            <div className="admin-sidebar-foot">DRAG TO REORDER · KEEP FEATURED AND ADDITIONAL PROJECTS IN THEIR GROUPS</div>
          </aside>

          <section className="admin-editor">
            {!draft ? <div className="admin-empty-editor">Choose a project or add a new one.</div> : (
              <>
                <div className="admin-editor-heading">
                  <div><span className="admin-section-kicker">PROJECT DETAILS</span><h2>Edit project</h2></div>
                  <div className="admin-editor-tools">
                    <button type="button" className="admin-square-button" onClick={() => moveProject(-1)} disabled={selectedGroupIndex <= 0} aria-label="Move project up">↑</button>
                    <button type="button" className="admin-square-button" onClick={() => moveProject(1)} disabled={selectedGroupIndex < 0 || selectedGroupIndex >= selectedGroup.length - 1} aria-label="Move project down">↓</button>
                    <button type="button" className="admin-quiet-button admin-duplicate-button" onClick={duplicateProject}>Duplicate</button>
                    <button type="button" className="admin-delete-button" onClick={removeProject} disabled={draft.featured}>Delete</button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <label className="admin-field"><span>Project name</span><input value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} /></label>
                  <label className="admin-field"><span>Project ID / slug</span><input value={draft.id} onChange={(event) => updateDraft("id", slugify(event.target.value))} disabled={draft.featured} /><small>Lowercase letters, numbers and hyphens. Featured IDs are fixed to protect the motion deck.</small></label>
                  <label className="admin-field admin-field--wide"><span>Subtitle / category</span><input value={draft.subtitle} onChange={(event) => updateDraft("subtitle", event.target.value)} /></label>
                  <label className="admin-field"><span>Client / brand</span><input value={draft.clientName ?? ""} onChange={(event) => updateDraft("clientName", event.target.value)} placeholder="Client or brand name" /></label>
                  <label className="admin-field"><span>My role</span><input value={draft.myRole ?? ""} onChange={(event) => updateDraft("myRole", event.target.value)} placeholder="e.g. Lead developer" /></label>
                  <label className="admin-field"><span>Year</span><input value={draft.projectYear ?? ""} onChange={(event) => updateDraft("projectYear", event.target.value)} placeholder="2026" /></label>
                  <label className="admin-field"><span>Duration</span><input value={draft.duration ?? ""} onChange={(event) => updateDraft("duration", event.target.value)} placeholder="e.g. 6 weeks" /></label>
                  <label className="admin-field"><span>Industry</span><input value={draft.industry ?? ""} onChange={(event) => updateDraft("industry", event.target.value)} placeholder="e.g. Jewellery / Hospitality" /></label>
                  <label className="admin-field"><span>Project layout</span><select value={draft.layoutPreset ?? "standard"} onChange={(event) => updateDraft("layoutPreset", event.target.value as ProjectLayoutPreset)}><option value="standard">Standard — balanced</option><option value="editorial">Editorial — refined case study</option><option value="visual-first">Visual first — larger media</option><option value="case-study">Case study — narrative details</option></select><small>Changes the public project presentation without altering the deck behaviour.</small></label>
                  <label className="admin-field admin-field--wide"><span>Project description</span><textarea rows={4} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} /></label>
                  <label className="admin-field admin-field--wide"><span>Scope of work</span><textarea rows={2} value={draft.scope ?? ""} onChange={(event) => updateDraft("scope", event.target.value)} placeholder="Services, responsibilities or deliverables" /></label>
                  <label className="admin-field admin-field--wide"><span>Challenge</span><textarea rows={2} value={draft.challenge ?? ""} onChange={(event) => updateDraft("challenge", event.target.value)} placeholder="What problem needed to be solved?" /></label>
                  <label className="admin-field admin-field--wide"><span>Approach / solution</span><textarea rows={2} value={draft.approach ?? ""} onChange={(event) => updateDraft("approach", event.target.value)} placeholder="How did you approach the work?" /></label>
                  <label className="admin-field admin-field--wide"><span>Outcome / result</span><textarea rows={2} value={draft.outcome ?? ""} onChange={(event) => updateDraft("outcome", event.target.value)} placeholder="Describe a verified outcome, if available" /></label>
                  <label className="admin-field"><span>Short highlight / metric</span><input value={draft.metric} onChange={(event) => updateDraft("metric", event.target.value)} /></label>
                  <label className="admin-field"><span>Technology stack</span><input value={draft.tech} onChange={(event) => updateDraft("tech", event.target.value)} /></label>
                  <label className="admin-field admin-field--wide"><span>Technology tags <small>Separate with commas</small></span><input value={draft.tags.join(", ")} onChange={(event) => updateDraft("tags", commaList(event.target.value))} /></label>
                  <label className="admin-field admin-field--wide"><span>Project highlights <small>One item per line</small></span><textarea rows={3} value={draft.proofPoints.join("\n")} onChange={(event) => updateText("proofPoints", event.target.value)} /></label>
                  <label className="admin-field admin-field--wide"><span>Project website / fallback URL</span><input type="url" value={projectUrl} onChange={(event) => updateProjectUrl(event.target.value)} placeholder="https://your-project.com" /></label>
                  <label className="admin-field admin-field--wide"><span>Project links <small>One per line: Label | https://url | demo</small></span><textarea rows={3} value={formatLinks(draft.links)} onChange={(event) => updateDraft("links", parseLinks(event.target.value))} placeholder="Visit Website | https://example.com | demo" /></label>
                  <div className="admin-field admin-field--wide admin-project-media-field">
                    <span>Project media gallery</span>
                    <ProjectMediaPicker
                      value={projectMediaItems(draft)}
                      onChange={(items) => updateDraft("media", items)}
                    />
                    <small>Gallery edits are saved with this project and remain drafts until global publishing.</small>
                  </div>
                </div>

                <div className="admin-publish-controls">
                  <label className="admin-check-row"><input type="checkbox" checked={draft.featured} onChange={(event) => updateDraft("featured", event.target.checked)} /><span><strong>Featured project</strong><small>Uses one of the 3 cinematic project-deck slots.</small></span></label>
                  <label className="admin-check-row"><input type="checkbox" checked={draft.published} disabled={draft.featured} onChange={(event) => updateDraft("published", event.target.checked)} /><span><strong>Published</strong><small>Visible on the public portfolio.</small></span></label>
                </div>

                <div className="admin-editor-footer">
                  <p>{dirty ? "You have unsaved changes." : "All changes are saved."}</p>
                  <button type="button" className="admin-primary-button admin-save-button" onClick={saveAll} disabled={saving || !dirty}>
                    {saving ? "Saving changes…" : "Save all changes"}<span aria-hidden="true">↗</span>
                  </button>
                </div>
              </>
            )}
          </section>
        </div>

        <p className="admin-storage-note"><span>LOCAL STORAGE</span> Project edits are staged in <code>data/drafts/projects.json</code>. They become public after global publishing. Uploaded media lives in <code>public/uploads/projects/</code>.</p>
      </div>
    </main>
  );
}
