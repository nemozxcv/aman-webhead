"use client";

import BrandLogo from "@/components/BrandLogo";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ProjectContent, ProjectMedia } from "@/lib/project-types";

type MediaAsset = {
  id: string;
  name: string;
  url: string;
  type: "image" | "video";
  mime: string;
  size: number;
  modifiedAt: string;
};

type Notice = { type: "success" | "error"; message: string } | null;
type Filter = "all" | "image" | "video";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mediaLabel(filename: string) {
  return filename.replace(/^[a-f0-9]{8}-/i, "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

function legacyGallery(project: ProjectContent): ProjectMedia[] {
  if (project.media !== undefined) return project.media;
  return project.images.map((src, index) => ({
    id: `legacy-${project.id}-${index}`,
    type: "image" as const,
    src,
    alt: project.imageAlts[index] ?? project.title,
  }));
}

export default function MediaLibrary() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [projects, setProjects] = useState<ProjectContent[]>([]);
  const [targetProjectId, setTargetProjectId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [altText, setAltText] = useState<Record<string, string>>({});
  const [posterByUrl, setPosterByUrl] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState("");
  const [savingGallery, setSavingGallery] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function loadLibrary() {
    const [mediaResponse, projectResponse] = await Promise.all([
      fetch("/api/admin/media", { cache: "no-store" }),
      fetch("/api/admin/projects", { cache: "no-store" }),
    ]);
    if (mediaResponse.status === 401 || projectResponse.status === 401) {
      window.location.replace("/admin/login");
      return;
    }
    const [mediaResult, projectResult] = await Promise.all([mediaResponse.json(), projectResponse.json()]);
    if (!mediaResponse.ok) throw new Error(mediaResult.error || "Could not load media.");
    if (!projectResponse.ok) throw new Error(projectResult.error || "Could not load projects.");
    setAssets(mediaResult.assets as MediaAsset[]);
    setProjects(projectResult.projects as ProjectContent[]);
    setTargetProjectId((current) => current || projectResult.projects[0]?.id || "");
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/media", { cache: "no-store" }).then(async (response) => {
        const result = await response.json();
        if (response.status === 401) { window.location.replace("/admin/login"); throw new Error("Session expired."); }
        if (!response.ok) throw new Error(result.error || "Could not load media.");
        return result.assets as MediaAsset[];
      }),
      fetch("/api/admin/projects", { cache: "no-store" }).then(async (response) => {
        const result = await response.json();
        if (response.status === 401) { window.location.replace("/admin/login"); throw new Error("Session expired."); }
        if (!response.ok) throw new Error(result.error || "Could not load projects.");
        return result.projects as ProjectContent[];
      }),
    ]).then(([loadedAssets, loadedProjects]) => {
      if (!active) return;
      setAssets(loadedAssets);
      setProjects(loadedProjects);
      setTargetProjectId(loadedProjects[0]?.id ?? "");
    }).catch((error: unknown) => {
      if (active) setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load media library." });
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const targetProject = projects.find((project) => project.id === targetProjectId) ?? null;
  const gallery = targetProject ? legacyGallery(targetProject) : [];
  const usedUrls = useMemo(() => {
    const urls = new Set<string>();
    projects.forEach((project) => {
      project.images.forEach((src) => urls.add(src));
      (project.media ?? []).forEach((item) => { urls.add(item.src); if (item.poster) urls.add(item.poster); });
    });
    return urls;
  }, [projects]);
  const filteredAssets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return assets.filter((asset) => (filter === "all" || asset.type === filter) && (!needle || asset.name.toLowerCase().includes(needle)));
  }, [assets, filter, search]);

  function showError(error: unknown) {
    setNotice({ type: "error", message: error instanceof Error ? error.message : "Something went wrong." });
  }

  async function uploadFiles(files: FileList | File[]) {
    const queue = Array.from(files);
    if (!queue.length) return;
    setUploading(true);
    setNotice(null);
    const uploaded: MediaAsset[] = [];
    try {
      for (let index = 0; index < queue.length; index += 1) {
        const file = queue[index];
        setUploadLabel(`Uploading ${index + 1} of ${queue.length}: ${file.name}`);
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/admin/media", { method: "POST", body: form });
        const result = await response.json();
        if (response.status === 401) { window.location.replace("/admin/login"); return; }
        if (!response.ok) throw new Error(`${file.name}: ${result.error || "Upload failed."}`);
        uploaded.push(result.asset as MediaAsset);
      }
      await loadLibrary();
      setSelected((current) => [...new Set([...current, ...uploaded.map((asset) => asset.url)])]);
      setNotice({ type: "success", message: `${uploaded.length} ${uploaded.length === 1 ? "file" : "files"} uploaded. Select a project and add them to its gallery.` });
    } catch (error) {
      await loadLibrary().catch(() => undefined);
      showError(error);
    } finally {
      setUploading(false);
      setUploadLabel("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function toggleAsset(url: string) {
    setSelected((current) => current.includes(url) ? current.filter((item) => item !== url) : [...current, url]);
    setNotice(null);
  }

  async function attachSelected() {
    if (!targetProject || !selected.length) return;
    const items = assets.filter((asset) => selected.includes(asset.url)).map((asset) => ({
      type: asset.type,
      src: asset.url,
      alt: altText[asset.url]?.trim() || mediaLabel(asset.name),
      id: asset.id,
      ...(asset.type === "video" && posterByUrl[asset.url] ? { poster: posterByUrl[asset.url] } : {}),
    }));
    setSavingGallery(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/media/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: targetProject.id, items }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not add media to this project.");
      setProjects(result.projects as ProjectContent[]);
      setSelected([]);
      setNotice({ type: "success", message: `Added ${items.length} media item(s) to ${targetProject.title}. Gallery changes saved as a draft. Publish the project when ready.` });
    } catch (error) { showError(error); }
    finally { setSavingGallery(false); }
  }

  async function updateGallery(next: ProjectMedia[]) {
    if (!targetProject) return;
    setSavingGallery(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/media/gallery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: targetProject.id, media: next }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not update this gallery.");
      setProjects(result.projects as ProjectContent[]);
      setNotice({ type: "success", message: `Gallery draft updated for ${targetProject.title}. Publish the project when ready.` });
    } catch (error) { showError(error); }
    finally { setSavingGallery(false); }
  }

  async function removeFromGallery(src: string) {
    if (!targetProject) return;
    const next = gallery.filter((item) => item.src !== src);
    await updateGallery(next);
  }

  async function removeAsset(asset: MediaAsset) {
    if (usedUrls.has(asset.url)) {
      setNotice({ type: "error", message: "This file is attached to a project. Remove it from the gallery first." });
      return;
    }
    if (!window.confirm(`Delete ${asset.name} permanently?`)) return;
    try {
      const response = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: asset.url }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this file.");
      setAssets((current) => current.filter((item) => item.url !== asset.url));
      setSelected((current) => current.filter((url) => url !== asset.url));
      setNotice({ type: "success", message: "Media file deleted." });
    } catch (error) { showError(error); }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  return (
    <main className="admin-dashboard admin-media-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><BrandLogo alt="" /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <div className="admin-topbar-actions">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/profile" className="admin-quiet-button">Site profile</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/settings" className="admin-quiet-button">Website settings</a>
          <a href="/admin/backups" className="admin-quiet-button">Backups</a>
          <a href="/" target="_blank" rel="noreferrer" className="admin-quiet-button">View website ↗</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / ASSETS</p>
            <h1>Media <em>library.</em></h1>
            <p className="admin-page-description">Upload portfolio screenshots and demo videos, then attach them to project galleries.</p>
          </div>
          <div className="admin-heading-stats">
            <div><strong>{assets.length}</strong><span>MEDIA FILES</span></div>
            <div><strong>{assets.filter((asset) => asset.type === "image").length}</strong><span>IMAGES</span></div>
            <div><strong>{assets.filter((asset) => asset.type === "video").length}</strong><span>VIDEOS</span></div>
          </div>
        </section>

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <section className="admin-upload-panel">
          <div>
            <span className="admin-section-kicker">UPLOAD ASSETS</span>
            <h2>Bring your projects to life.</h2>
            <p>Images up to 20 MB and MP4/WebM videos up to 100 MB. Multiple files can be selected together.</p>
          </div>
          <input ref={inputRef} className="admin-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm" multiple onChange={(event) => { if (event.target.files) void uploadFiles(event.target.files); }} />
          <button type="button" className="admin-primary-button admin-upload-button" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? "Uploading…" : "Choose images or videos"}<span aria-hidden="true">↑</span>
          </button>
          {uploadLabel ? <p className="admin-upload-status">{uploadLabel}</p> : null}
        </section>

        <section className="admin-media-toolbar">
          <div className="admin-media-filters" role="group" aria-label="Filter media">
            {(["all", "image", "video"] as Filter[]).map((value) => <button key={value} type="button" className={filter === value ? "is-active" : ""} onClick={() => setFilter(value)}>{value === "all" ? "All files" : value === "image" ? "Images" : "Videos"}</button>)}
          </div>
          <label className="admin-search admin-media-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search media files" /></label>
        </section>

        <section className="admin-media-workspace">
          <div className="admin-media-library-grid">
            {loading ? <p className="admin-empty">Loading media library…</p> : filteredAssets.length ? filteredAssets.map((asset) => {
              const checked = selected.includes(asset.url);
              const attached = usedUrls.has(asset.url);
              return (
                <article className={`admin-media-card${checked ? " is-selected" : ""}`} key={asset.id}>
                  <button className="admin-media-preview" type="button" onClick={() => toggleAsset(asset.url)} aria-pressed={checked} aria-label={`${checked ? "Deselect" : "Select"} ${asset.name}`}>
                    {asset.type === "image" ? <img src={asset.url} alt="" loading="lazy" /> : <><video src={asset.url} muted playsInline preload="metadata" /><span className="admin-media-play">▶</span></>}
                    <span className="admin-media-kind">{asset.type}</span>
                    <span className="admin-media-check">{checked ? "✓" : "+"}</span>
                  </button>
                  <div className="admin-media-card-copy">
                    <strong title={asset.name}>{mediaLabel(asset.name)}</strong>
                    <small>{formatBytes(asset.size)} · {attached ? "In use" : "Not attached"}</small>
                    <input aria-label={`Description for ${asset.name}`} value={altText[asset.url] ?? mediaLabel(asset.name)} onChange={(event) => setAltText((current) => ({ ...current, [asset.url]: event.target.value }))} placeholder="Describe this media" />
                    {asset.type === "video" ? (
                      <select aria-label={`Poster image for ${asset.name}`} value={posterByUrl[asset.url] ?? ""} onChange={(event) => setPosterByUrl((current) => ({ ...current, [asset.url]: event.target.value }))}>
                        <option value="">Use video frame as preview</option>
                        {assets.filter((candidate) => candidate.type === "image").map((image) => <option key={image.url} value={image.url}>{mediaLabel(image.name)}</option>)}
                      </select>
                    ) : null}
                    <button type="button" className="admin-media-delete" disabled={attached} onClick={() => void removeAsset(asset)}>{attached ? "In project gallery" : "Delete file"}</button>
                  </div>
                </article>
              );
            }) : <div className="admin-media-empty"><span>▧</span><strong>No media files yet</strong><p>Upload project screenshots or demonstration videos to get started.</p></div>}
          </div>

          <aside className="admin-gallery-panel">
            <span className="admin-section-kicker">PROJECT GALLERY</span>
            <h2>Build a showcase</h2>
            <label className="admin-field"><span>Choose project</span><select value={targetProjectId} onChange={(event) => setTargetProjectId(event.target.value)}>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label>
            <p className="admin-gallery-help">Select files in the library, then add them to the selected project. Reorder the gallery below.</p>
            <button type="button" className="admin-primary-button admin-attach-button" onClick={() => void attachSelected()} disabled={!selected.length || !targetProject || savingGallery}>{savingGallery ? "Saving…" : `Add ${selected.length || "selected"} to gallery`}<span>↗</span></button>
            <div className="admin-gallery-list">
              <div className="admin-gallery-list-heading"><strong>Current gallery</strong><small>{gallery.length}/20 items</small></div>
              {gallery.length ? gallery.map((item, index) => (
                <div className="admin-gallery-item" key={item.id || item.src}>
                  <span className="admin-gallery-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="admin-gallery-thumb">{item.type === "image" ? <img src={item.src} alt="" /> : <video src={item.src} muted playsInline preload="metadata" />}</span>
                  <span className="admin-gallery-item-copy"><strong>{item.alt || mediaLabel(item.src.split("/").pop() || "Media")}</strong><small>{item.type}</small></span>
                  <span className="admin-gallery-actions">
                    <button type="button" aria-label="Move media up" disabled={index === 0 || savingGallery} onClick={() => { const next = [...gallery]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; void updateGallery(next); }}>↑</button>
                    <button type="button" aria-label="Move media down" disabled={index === gallery.length - 1 || savingGallery} onClick={() => { const next = [...gallery]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; void updateGallery(next); }}>↓</button>
                    <button type="button" aria-label="Remove media from project" disabled={savingGallery} onClick={() => void removeFromGallery(item.src)}>×</button>
                  </span>
                </div>
              )) : <p className="admin-empty">No media attached to this project yet.</p>}
            </div>
          </aside>
        </section>

        <p className="admin-storage-note"><span>LOCAL MEDIA STORAGE</span> Files are saved in <code>public/uploads/projects/</code>. Back up this folder with <code>data/projects.json</code>. Local disk uploads are suitable for your local Node.js project; use persistent object storage before deploying to a serverless host.</p>
      </div>
    </main>
  );
}
