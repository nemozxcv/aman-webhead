"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProjectMedia } from "@/lib/project-types";

type MediaAsset = {
  id: string;
  name: string;
  url: string;
  type: "image" | "video";
  mime: string;
  size: number;
  modifiedAt: string;
};

type Props = {
  value: ProjectMedia[];
  onChange: (items: ProjectMedia[]) => void;
};

function labelFor(name: string) {
  return name.replace(/^[a-f0-9]{8}-/i, "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProjectMediaPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "image" | "video">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingAssets, setLoadingAssets] = useState(false);

  useEffect(() => {
    if (!open || loadingAssets) return;
    let active = true;
    setLoading(true);
    setError("");
    fetch("/api/admin/media", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          window.location.replace("/admin/login");
          throw new Error("Your admin session has expired.");
        }
        if (!response.ok) throw new Error(result.error || "Could not load the media library.");
        return result.assets as MediaAsset[];
      })
      .then((items) => { if (active) setAssets(items); })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load media.");
      })
      .finally(() => { if (active) { setLoading(false); setLoadingAssets(true); } });
    return () => { active = false; };
  }, [open, loadingAssets]);

  const attachedUrls = useMemo(() => new Set(value.map((item) => item.src)), [value]);
  const filteredAssets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return assets.filter((asset) =>
      (filter === "all" || asset.type === filter) &&
      (!needle || asset.name.toLowerCase().includes(needle)),
    );
  }, [assets, filter, search]);

  function toggleAsset(asset: MediaAsset) {
    if (attachedUrls.has(asset.url)) return;
    setSelected((current) => current.includes(asset.url)
      ? current.filter((url) => url !== asset.url)
      : current.length + value.length >= 20 ? current : [...current, asset.url]);
  }

  function attachSelected() {
    const chosen = assets.filter((asset) => selected.includes(asset.url) && !attachedUrls.has(asset.url));
    if (!chosen.length) return;
    const next: ProjectMedia[] = [
      ...value,
      ...chosen.map((asset) => ({
        id: asset.id,
        type: asset.type,
        src: asset.url,
        alt: labelFor(asset.name).slice(0, 240),
      })),
    ];
    onChange(next.slice(0, 20));
    setSelected([]);
    setOpen(false);
  }

  function updateAlt(index: number, alt: string) {
    onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, alt: alt.slice(0, 240) } : item));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function removeItem(index: number) {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="admin-project-media-manager">
      <div className="admin-project-media-heading">
        <div>
          <strong>{value.length} / 20 gallery items</strong>
          <small>{value.filter((item) => item.type === "image").length} images · {value.filter((item) => item.type === "video").length} videos</small>
        </div>
        <div className="admin-project-media-actions">
          <a href="/admin/media" className="admin-inline-link">Upload media ↗</a>
          <button type="button" className="admin-quiet-button" onClick={() => setOpen(true)} disabled={value.length >= 20}>Choose media</button>
        </div>
      </div>

      {value.length ? (
        <div className="admin-project-media-list">
          {value.map((item, index) => (
            <div className="admin-project-media-item" key={`${item.id}-${item.src}`}>
              <div className="admin-project-media-thumb">
                {item.type === "video" ? (
                  <video src={item.src} poster={item.poster} muted preload="metadata" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt="" />
                )}
                <span>{item.type === "video" ? "VIDEO" : "IMAGE"}</span>
              </div>
              <div className="admin-project-media-copy">
                <strong>{labelFor(item.src.split("/").pop() || item.id)}</strong>
                <label><span>Alt text / description</span><input value={item.alt} onChange={(event) => updateAlt(index, event.target.value)} placeholder="Describe this media" maxLength={240}/></label>
              </div>
              <div className="admin-project-media-order">
                <button type="button" className="admin-square-button" onClick={() => moveItem(index, -1)} disabled={index === 0} aria-label={`Move media ${index + 1} up`}>↑</button>
                <button type="button" className="admin-square-button" onClick={() => moveItem(index, 1)} disabled={index === value.length - 1} aria-label={`Move media ${index + 1} down`}>↓</button>
                <button type="button" className="admin-delete-button" onClick={() => removeItem(index)} aria-label={`Remove media ${index + 1}`}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-project-media-empty">No gallery items yet. Choose media from your library or upload new files.</div>
      )}

      {open ? (
        <div className="admin-media-picker-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="admin-media-picker-modal" role="dialog" aria-modal="true" aria-labelledby="admin-media-picker-title">
            <header className="admin-media-picker-header">
              <div><span className="admin-section-kicker">PROJECT GALLERY</span><h2 id="admin-media-picker-title">Choose media.</h2><p>Select uploaded screenshots or demonstration videos for this project.</p></div>
              <button type="button" className="admin-square-button" onClick={() => setOpen(false)} aria-label="Close media picker">×</button>
            </header>
            <div className="admin-media-picker-toolbar">
              <div className="admin-media-filters" role="group" aria-label="Filter media assets">
                {(["all", "image", "video"] as const).map((kind) => <button key={kind} type="button" className={filter === kind ? "is-active" : ""} onClick={() => setFilter(kind)}>{kind === "all" ? "All files" : kind === "image" ? "Images" : "Videos"}</button>)}
              </div>
              <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search uploaded media" /></label>
            </div>
            {error ? <div className="admin-notice admin-notice--error">{error}</div> : null}
            <div className="admin-media-picker-grid">
              {loading ? <div className="admin-loading">Loading media library…</div> : filteredAssets.map((asset) => {
                const isAttached = attachedUrls.has(asset.url);
                const isSelected = selected.includes(asset.url);
                return (
                  <button type="button" key={asset.id} className={`admin-media-picker-card${isSelected ? " is-selected" : ""}${isAttached ? " is-attached" : ""}`} onClick={() => toggleAsset(asset)} disabled={isAttached || (!isSelected && selected.length + value.length >= 20)}>
                    <span className="admin-media-picker-thumb">
                      {asset.type === "video" ? <><video src={asset.url} muted preload="metadata"/><span className="admin-media-picker-play">▶</span></> : <img src={asset.url} alt=""/>}
                      <span className="admin-media-picker-check">{isAttached ? "Added" : isSelected ? "✓" : "+"}</span>
                    </span>
                    <strong>{labelFor(asset.name)}</strong>
                    <small>{asset.type.toUpperCase()} · {formatBytes(asset.size)}</small>
                  </button>
                );
              })}
              {!loading && filteredAssets.length === 0 ? <div className="admin-media-empty"><span>＋</span><strong>No media found</strong><p>Upload images or videos in the Media Library, then return here.</p><a href="/admin/media" className="admin-inline-link">Open Media Library ↗</a></div> : null}
            </div>
            <footer className="admin-media-picker-footer">
              <span>{selected.length} selected · {value.length} already in gallery</span>
              <div><button type="button" className="admin-quiet-button" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="admin-primary-button" onClick={attachSelected} disabled={!selected.length}>Add selected media <span>↗</span></button></div>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}
