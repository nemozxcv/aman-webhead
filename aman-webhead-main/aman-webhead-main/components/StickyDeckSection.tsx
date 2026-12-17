"use client";

import React, { useCallback, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Image from "next/image";
import { DEFAULT_PROJECTS } from "../lib/project-defaults";
import type { ProjectContent, ProjectMedia } from "../lib/project-types";
import type { PageBuilderContent } from "../lib/site-content-types";
import { ArrowUpRightIcon } from "./ui/icons";
import { CometCard } from "@/components/ui/comet-card";
import { HoverScrambleText } from "./ui/HoverScrambleText";
import { getLenis } from "../lib/lenisInstance";
import { PROJECT_PHASES } from "../lib/chapterPhases";
import { IMMERSIVE_SCROLL_MEDIA_QUERY } from "../lib/mediaQueries";
import { trapFocus } from "../lib/trapFocus";
import { MOTION_FAILED_EVENT } from "../lib/motionEvents";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/* Tiles rendered inline in a row's panel. The rest live one click away
   in the lightbox, which already handles multi-image nav and zoom. */
const INLINE_TILES = 3;

/* ─── Accent hues per project ─────────────────────────────────────── */
const CARD_HUES: Record<string, string> = {
  blisseallure:   "38, 42%, 67%",
  "fort-rampura": "24, 48%, 64%",
  "four-sigmatic": "105, 24%, 58%",
  "ricky-tasha": "350, 24%, 65%",
  "luxelume-india": "190, 28%, 62%",
  "pams-bakery": "8, 42%, 68%",
  "ijs-coding": "210, 28%, 64%",
};

const N = 3;
const AUTOPLAY_DWELL_MS = 5600;
const AUTOPLAY_INTERACTION_PAUSE_MS = 7000;
const pad = (n: number) => String(n).padStart(2, "0");
const hueOf = (id: string) => CARD_HUES[id] ?? "188, 45%, 52%";

/* Each project gets an intentional reading beat. The two narrow ranges are
   the only places where slides crossfade; rail jumps target the centre of a
   hold, never the sticky track's release boundary. */
const PROJECT_HOLDS = PROJECT_PHASES.holds;
if (
  process.env.NODE_ENV !== "production" &&
  PROJECT_HOLDS.length !== N
) {
  throw new Error("PROJECT_PHASES.holds must match the 3 featured project slots");
}

const projectPositionAt = (progress: number) => {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= PROJECT_HOLDS[0].end) return 0;
  if (p < PROJECT_HOLDS[1].start) {
    return (p - PROJECT_HOLDS[0].end) /
      (PROJECT_HOLDS[1].start - PROJECT_HOLDS[0].end);
  }
  if (p <= PROJECT_HOLDS[1].end) return 1;
  if (p < PROJECT_HOLDS[2].start) {
    return 1 + (p - PROJECT_HOLDS[1].end) /
      (PROJECT_HOLDS[2].start - PROJECT_HOLDS[1].end);
  }
  return 2;
};

/* power4.inOut — mirrors the {A} monogram's scroll-to feel for click jumps */
const power4InOut = (t: number) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

type Project = ProjectContent;

interface LightboxState {
  items: ProjectMedia[];
  title: string;
  hue: string;
  start: number;
}

/* ═══════════════════════════════════════════════════════════════════
   LIGHTBOX — enlarged image viewer

   Portalled to document.body: a position:fixed overlay rendered in-tree
   would anchor to the transformed .stack-section, not the viewport.
   Pauses Lenis while open and restores focus to the trigger on close.
   ═══════════════════════════════════════════════════════════════════ */
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;

function Lightbox({ items, title, hue, start, onClose }: LightboxState & { onClose: () => void }) {
  const [i, setI] = useState(start);
  const currentItem = items[i];
  const isImage = currentItem?.type === "image";
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const multi = items.length > 1;

  /* ── Zoom / pan ──────────────────────────────────────────────────
     Wide architecture diagrams (up to 7.2:1) fit the 92vw box at only
     ~50px tall on a phone — unreadable without magnification. Pointer
     Events cover mouse drag and two-finger pinch with one code path,
     so there's no library and no touch/mouse branch. */
  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0 });
  const [animateZoom, setAnimateZoom] = useState(false);
  const [dragging, setDragging] = useState(false);
  const zoomed = zoom.scale > 1.001;
  /* Mirrors `zoom` for the pointer handlers, which need the live value
     without re-subscribing. Synced in an effect (never during render);
     effects flush before any user event, so handlers never read stale. */
  const zoomRef = useRef(zoom);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);
  /* Live pointers, plus gesture bookkeeping that must not trigger
     re-renders mid-drag. */
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<{ dist: number; scale: number; x: number; y: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const lastTapRef = useRef(0);
  /* Chromium synthesizes a dblclick from a double-TAP as well as from a
     mouse double-click, so the native handler and the tap detector below
     would both fire on touch and cancel each other out. This records the
     device that started the gesture so exactly one path ever runs. */
  const lastPointerTypeRef = useRef<string>("mouse");

  /* Keep the image overlapping the stage: at scale s the image can move
     at most (s-1)/2 of its rendered size before an edge crosses centre. */
  const clamp = useCallback((scale: number, x: number, y: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x, y };
    const maxX = Math.max(0, (rect.width * scale - rect.width) / 2);
    const maxY = Math.max(0, (rect.height * scale - rect.height) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  }, []);

  const resetZoom = useCallback((animate = true) => {
    setAnimateZoom(animate);
    setZoom({ scale: 1, x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback(
    (nextScale: number, originX = 0, originY = 0) => {
      const scale = Math.min(MAX_ZOOM, Math.max(1, nextScale));
      if (scale <= 1.001) {
        setZoom({ scale: 1, x: 0, y: 0 });
        return;
      }
      setZoom(() => ({ scale, ...clamp(scale, originX, originY) }));
    },
    [clamp],
  );

  /* Double click/tap toggles between fit and DOUBLE_TAP_ZOOM, anchored
     on the pointer so you magnify what you aimed at. */
  const toggleZoomAt = useCallback(
    (clientX: number, clientY: number) => {
      setAnimateZoom(true);
      if (zoomRef.current.scale > 1.001) {
        setZoom({ scale: 1, x: 0, y: 0 });
        return;
      }
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = rect.left + rect.width / 2 - clientX;
      const dy = rect.top + rect.height / 2 - clientY;
      const scale = DOUBLE_TAP_ZOOM;
      setZoom({ scale, ...clamp(scale, dx * (scale - 1), dy * (scale - 1)) });
    },
    [clamp],
  );

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      const pointers = pointersRef.current;
      lastPointerTypeRef.current = event.pointerType;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        gestureRef.current = {
          dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
          scale: zoomRef.current.scale,
          x: zoomRef.current.x,
          y: zoomRef.current.y,
        };
        panRef.current = null;
        return;
      }

      if (pointers.size === 1) {
        /* Touch only: mice get native onDoubleClick. Running both paths
           for a mouse fires two toggles per double-click — zoom in, then
           straight back out. */
        if (event.pointerType !== "mouse") {
          const now = Date.now();
          if (now - lastTapRef.current < 300) {
            lastTapRef.current = 0;
            toggleZoomAt(event.clientX, event.clientY);
            return;
          }
          lastTapRef.current = now;
        }
        if (zoomRef.current.scale > 1.001) {
          setAnimateZoom(false);
          setDragging(true);
          panRef.current = {
            x: event.clientX,
            y: event.clientY,
            ox: zoomRef.current.x,
            oy: zoomRef.current.y,
          };
          (event.target as Element).setPointerCapture?.(event.pointerId);
        }
      }
    },
    [toggleZoomAt],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      const pointers = pointersRef.current;
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      const gesture = gestureRef.current;
      if (pointers.size === 2 && gesture) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        setAnimateZoom(false);
        applyZoom((dist / gesture.dist) * gesture.scale, gesture.x, gesture.y);
        return;
      }

      const pan = panRef.current;
      if (pan && pointers.size === 1) {
        const scale = zoomRef.current.scale;
        setZoom({
          scale,
          ...clamp(scale, pan.ox + (event.clientX - pan.x), pan.oy + (event.clientY - pan.y)),
        });
      }
    },
    [applyZoom, clamp],
  );

  const endPointer = useCallback((event: React.PointerEvent) => {
    const pointers = pointersRef.current;
    pointers.delete(event.pointerId);
    if (pointers.size < 2) gestureRef.current = null;
    if (pointers.size === 0) {
      panRef.current = null;
      setDragging(false);
    }
  }, []);

  /* Ctrl/⌘ + wheel zoom. A native non-passive listener, NOT React's
     onWheel: React ≥17 delegates wheel through a PASSIVE root listener,
     so preventDefault() there is a no-op (console warning) and the
     browser's own ctrl+wheel page-zoom fires alongside the image zoom. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !isImage) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setAnimateZoom(false);
      const next = zoomRef.current.scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12);
      applyZoom(next, zoomRef.current.x, zoomRef.current.y);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [applyZoom, isImage]);

  /* Changing image always returns to fit — carrying a pan offset onto a
     differently-shaped image would land you somewhere arbitrary. */
  const prev = useCallback(() => {
    resetZoom(false);
    setI((v) => (v - 1 + items.length) % items.length);
  }, [items.length, resetZoom]);
  const next = useCallback(() => {
    resetZoom(false);
    setI((v) => (v + 1) % items.length);
  }, [items.length, resetZoom]);


  useEffect(() => {
    const lenis = getLenis();
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lenis?.stop();
    closeButtonRef.current?.focus();
    const dialog = dialogRef.current;
    const releaseFocusTrap = dialog
      ? trapFocus(dialog, { fallbackFocus: dialog })
      : () => undefined;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        /* Esc unwinds one level: zoomed → fit, then fit → closed. */
        if (zoomRef.current.scale > 1.001) {
          resetZoom();
          return;
        }
        onClose();
        return;
      }
      if (event.key === "ArrowLeft" && multi) {
        event.preventDefault();
        prev();
        return;
      }
      if (event.key === "ArrowRight" && multi) {
        event.preventDefault();
        next();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      releaseFocusTrap();
      document.body.style.overflow = previousBodyOverflow;
      lenis?.start();
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [multi, next, onClose, prev, resetZoom]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={dialogRef}
      className="cs-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} project media`}
      tabIndex={-1}
      /* While zoomed the backdrop must not dismiss: a pan that ends
         outside the image would otherwise close the viewer. */
      onClick={() => {
        if (zoomRef.current.scale > 1.001) return;
        onClose();
      }}
    >
      <button
        ref={closeButtonRef}
        type="button"
        className="cs-lightbox-close"
        aria-label="Close"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
      >
        ✕
      </button>
      <div
        ref={stageRef}
        className={`cs-lightbox-stage${zoomed ? " is-zoomed" : ""}${dragging ? " is-dragging" : ""}`}
        style={{ "--card-hue": hue } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (!isImage) return;
          /* Touch already zoomed via the tap detector in onPointerDown;
             acting on the synthesized dblclick too would undo it. */
          if (lastPointerTypeRef.current !== "mouse") return;
          toggleZoomAt(e.clientX, e.clientY);
        }}
        onPointerDown={isImage ? onPointerDown : undefined}
        onPointerMove={isImage ? onPointerMove : undefined}
        onPointerUp={isImage ? endPointer : undefined}
        onPointerCancel={isImage ? endPointer : undefined}
      >
        {isImage ? (
          <Image
            className="cs-lightbox-img"
            src={currentItem.src}
            alt={currentItem.alt || title}
            width={2400}
            height={1500}
            quality={95}
            sizes="92vw"
            draggable={false}
            style={{
              transform: `translate3d(${zoom.x}px, ${zoom.y}px, 0) scale(${zoom.scale})`,
              transition: animateZoom ? "transform 0.28s var(--ease-out-expo)" : "none",
            }}
          />
        ) : (
          <video
            className="cs-lightbox-video"
            src={currentItem.src}
            poster={currentItem.poster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            aria-label={currentItem.alt || title}
          />
        )}

        {multi && (
          <>
            <button className="cs-lightbox-arrow cs-lightbox-prev" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); prev(); }}>‹</button>
            <button className="cs-lightbox-arrow cs-lightbox-next" aria-label="Next image" onClick={(e) => { e.stopPropagation(); next(); }}>›</button>
          </>
        )}

        <div className="cs-lightbox-caption mono">{currentItem?.alt || title}</div>

        {multi && (
          <div className="cs-lightbox-dots">
            {items.map((item, d) => (
              <button
                key={item.id || item.src}
                className={`cs-dot${d === i ? " is-active" : ""}`}
                aria-label={`${item.type === "video" ? "Video" : "Image"} ${d + 1}`}
                aria-current={d === i}
                /* Same contract as prev/next: changing image returns to
                   fit — a pan offset carried onto a differently-shaped
                   image lands somewhere arbitrary. */
                onClick={(e) => { e.stopPropagation(); resetZoom(false); setI(d); }}
              />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

function getProjectMedia(project: Project): ProjectMedia[] {
  if (project.media !== undefined) return project.media;
  return (project.images ?? []).map((src, index) => ({
    id: `legacy-${project.id}-${index}`,
    type: "image" as const,
    src,
    alt: project.imageAlts?.[index] ?? project.title,
  }));
}

/* ═══════════════════════════════════════════════════════════════════
   PROJECT VISUAL — mixed image/video carousel

   Holds the carousel index so the under-image caption (imageAlts[cur])
   and the crossfading images stay in lock-step. The image body opens
   the lightbox; arrows/dots are siblings (not nested in the clickable)
   and stopPropagation so they never trigger it.
   ═══════════════════════════════════════════════════════════════════ */
function ProjectVisual({ project, hue, priority, eager, onOpen }: {
  project: Project;
  hue: string;
  priority: boolean;
  eager: boolean;
  onOpen: (start: number) => void;
}) {
  const media = getProjectMedia(project);
  const [cur, setCur] = useState(0);
  const multi = media.length > 1;

  /* Once an image has been shown, keep it mounted — prevents unmount/
     refetch flashes when navigating back after the ±1 window moves on.
     State (not a ref) because render reads it — react-hooks/refs forbids
     reading ref.current during render. Updated via the React-docs
     "adjust state during render" pattern (guarded by tracked prev
     cur/eager) rather than an effect, since react-hooks/set-state-in-effect
     forbids unconditional setState inside a useEffect body. */
  const [shown, setShown] = useState<Set<number>>(() => new Set([0]));
  const [trackedCur, setTrackedCur] = useState(cur);
  const [trackedEager, setTrackedEager] = useState(eager);
  if (cur !== trackedCur || eager !== trackedEager) {
    setTrackedCur(cur);
    setTrackedEager(eager);
    const lo = Math.max(0, cur - 1);
    const hi = Math.min(media.length - 1, cur + 1);
    const toAdd = eager ? [cur, lo, hi] : [cur];
    if (!toAdd.every((i) => shown.has(i))) {
      const next = new Set(shown);
      toAdd.forEach((i) => next.add(i));
      setShown(next);
    }
  }

  const prev = () => setCur((v) => (v - 1 + media.length) % media.length);
  const next = () => setCur((v) => (v + 1) % media.length);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(cur); }
    else if (multi && e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    else if (multi && e.key === "ArrowRight") { e.preventDefault(); next(); }
  };



  return (
    <div className="cs-visual-col">
      <CometCard rotateDepth={10} translateDepth={6}>
        <div className="cs-visual" style={{ "--card-hue": hue } as React.CSSProperties}>
          <div className="sd-card-accent" aria-hidden="true" />

          {/* Clickable image surface (role=button) — arrows/dots sit outside it */}
          <div
            className="cs-imgwrap"
            role="button"
            tabIndex={0}
            data-cursor-ignore
            aria-label={`Open ${project.title} project media`}
            onClick={() => onOpen(cur)}
            onKeyDown={onKey}
          >
            {media.map((item, idx) => {
              const show = idx === 0 || (eager && Math.abs(idx - cur) <= 1) || shown.has(idx);
              return (
                <div
                  key={item.id || item.src}
                  className={`cs-img-slide${idx === cur ? " is-cur" : ""}`}
                  aria-hidden={idx !== cur}
                >
                  {show && (item.type === "image" ? (
                    <Image
                      src={item.src}
                      alt={item.alt || project.title}
                      fill
                      sizes="(max-width: 900px) 100vw, 55vw"
                      className="sd-img"
                      priority={priority && idx === 0}
                    />
                  ) : (
                    <>
                      <video className="sd-img cs-media-video-preview" src={item.src} poster={item.poster} muted playsInline preload="metadata" />
                      <span className="cs-media-play-indicator" aria-hidden="true">▶</span>
                    </>
                  ))}
                </div>
              );
            })}
            <div className="sd-img-vignette" aria-hidden="true" />
          </div>

          {multi && (
            <>
              <button type="button" className="cs-arrow cs-arrow-prev" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); prev(); }}>‹</button>
              <button type="button" className="cs-arrow cs-arrow-next" aria-label="Next image" onClick={(e) => { e.stopPropagation(); next(); }}>›</button>
              <div className="cs-dots">
                {media.map((item, d) => (
                  <button
                    key={item.id || item.src}
                    type="button"
                    className={`cs-dot${d === cur ? " is-active" : ""}`}
                    aria-label={`Show ${item.type} ${d + 1}`}
                    aria-current={d === cur}
                    onClick={(e) => { e.stopPropagation(); setCur(d); }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </CometCard>

      {/* The descriptive caption stays with the current image. The lead
          outcome metric belongs in the copy hierarchy beside the visual. */}
      <div className="cs-caption mono">
        <span className="cs-caption-alt">{media[cur]?.alt || project.title}</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   PROJECT SLIDE — one case-study card (visual column + copy column)
   ═══════════════════════════════════════════════════════════════════ */
function ProjectSlide({ project, index, hue, eager, active, scrubActive, caseStudyHref, onOpen }: {
  project: Project;
  index: number;
  hue: string;
  eager: boolean;
  active: boolean;
  scrubActive: boolean;
  caseStudyHref: string;
  onOpen: (start: number) => void;
}) {
  const tags = project.tags as readonly string[];
  const metric = (project as { metric?: string }).metric ?? tags[0];
  const note = (project as { note?: string }).note;
  const hasImage = getProjectMedia(project).length > 0;
  const pipeline = (project as { pipeline?: readonly string[] }).pipeline;

  /* Touch-only: tap a tag to toggle its glow on/off (desktop keeps :hover,
     and stays untouched — no extra tab stops). */
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const [glow, setGlow] = useState<Set<number>>(new Set());
  const toggleGlow = (i: number) =>
    setGlow((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <article
      id={`project-${project.id}`}
      className={`cs-slide cs-slide--${project.layoutPreset ?? "standard"}`}
      data-layout={project.layoutPreset ?? "standard"}
      data-project-id={project.id}
      data-cursor-label={project.title}
      style={{ "--card-hue": hue } as React.CSSProperties}
      aria-label={`Project: ${project.title}`}
      aria-hidden={scrubActive && !active}
      inert={scrubActive && !active ? true : undefined}
    >
      {/* LEFT — visual column */}
      {hasImage ? (
        <ProjectVisual project={project} hue={hue} priority={index === 0} eager={eager} onOpen={onOpen} />
      ) : (
        <div className="cs-visual-col">
          <CometCard rotateDepth={10} translateDepth={6}>
            <div className="cs-visual" style={{ "--card-hue": hue } as React.CSSProperties}>
              <div className="sd-card-accent" aria-hidden="true" />
              {pipeline ? (
                <div
                  className="sd-pipeline"
                  style={{ background: `hsl(${hue.split(",")[0]}, 15%, 8%)` }}
                  aria-label="Processing pipeline"
                >
                  {pipeline.map((step, si, arr) => (
                    <React.Fragment key={step}>
                      <div className="sd-pipeline-node" style={{ animationDelay: `${si * 0.4}s` }}>
                        {step}
                      </div>
                      {si < arr.length - 1 && (
                        <div className="sd-pipeline-wire">
                          <div className="sd-pipeline-pulse" style={{ animationDelay: `${si * 0.4}s` }} />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <div
                  className="sd-placeholder"
                  style={{ background: `hsl(${hue.split(",")[0]}, 12%, 8%)` }}
                  aria-hidden="true"
                >
                  <span className="sd-placeholder-label mono">{project.title.toUpperCase()}</span>
                </div>
              )}
            </div>
          </CometCard>
        </div>
      )}

      {/* RIGHT — copy */}
      <div className="cs-text">
        <h3 className="cs-title">{project.title}</h3>
        <span className="cs-subtitle" style={{ color: `hsl(${hue})` }}>
          {project.subtitle}
        </span>
        {(project.clientName || project.myRole || project.projectYear || project.duration || project.industry) ? (
          <dl className="cs-project-meta">
            {project.clientName ? <div><dt>CLIENT</dt><dd>{project.clientName}</dd></div> : null}
            {project.myRole ? <div><dt>ROLE</dt><dd>{project.myRole}</dd></div> : null}
            {project.projectYear ? <div><dt>YEAR</dt><dd>{project.projectYear}</dd></div> : null}
            {project.duration ? <div><dt>DURATION</dt><dd>{project.duration}</dd></div> : null}
            {project.industry ? <div><dt>INDUSTRY</dt><dd>{project.industry}</dd></div> : null}
          </dl>
        ) : null}
        {metric ? <p className="cs-metric mono">{metric}</p> : null}
        {project.description ? <p className="cs-desc">{project.description}</p> : null}
        {(project.scope || project.challenge || project.approach || project.outcome) ? (
          <div className="cs-case-details">
            {project.scope ? <div><span>SCOPE</span><p>{project.scope}</p></div> : null}
            {project.challenge ? <div><span>CHALLENGE</span><p>{project.challenge}</p></div> : null}
            {project.approach ? <div><span>APPROACH</span><p>{project.approach}</p></div> : null}
            {project.outcome ? <div className="cs-case-outcome"><span>OUTCOME</span><p>{project.outcome}</p></div> : null}
          </div>
        ) : null}
        <ul className="cs-proof" aria-label={`${project.title} technical highlights`}>
          {((project as { proofPoints?: readonly string[] }).proofPoints ?? []).map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        {note && <p className="cs-note mono">{note}</p>}
        <ul className="sd-card-tags" aria-label="Technologies">
          {tags.map((tag, ti) => (
            <li
              key={tag}
              className={`sd-tag mono${glow.has(ti) ? " is-glow" : ""}`}
              {...(isTouch
                ? {
                    role: "button" as const,
                    tabIndex: 0,
                    "aria-pressed": glow.has(ti),
                    onClick: () => toggleGlow(ti),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleGlow(ti);
                      }
                    },
                  }
                : {})}
            >
              {tag}
            </li>
          ))}
        </ul>
        <div className="cs-links">
          <a href={caseStudyHref} className="sd-card-link cs-case-study-link" aria-label={`Read ${project.title} case study`}>
            <span>Read case study</span>
            <ArrowUpRightIcon />
          </a>
          {((project as { links?: readonly { label: string; href: string; demo?: boolean }[] }).links
            ?? [{ label: "View Source", href: project.github }]).map((l, li) => (
            <a
              key={li}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`sd-card-link${l.demo ? " cs-demo" : ""}`}
              aria-label={`${l.label}, ${project.title}`}
            >
              <span>{l.label}</span>
              <ArrowUpRightIcon />
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function StickyDeckSection({
  portfolioSectionRef,
  motionEnabled = true,
  projects = DEFAULT_PROJECTS,
  previewMode = false,
  pageBuilder,
}: {
  portfolioSectionRef?: React.RefObject<HTMLElement | null>;
  motionEnabled?: boolean;
  projects?: ProjectContent[];
  previewMode?: boolean;
  pageBuilder?: PageBuilderContent["copy"]["projects"];
}) {
  const fallbackRef = useRef<HTMLElement>(null);
  const sectionRef = portfolioSectionRef || fallbackRef;
  const trackRef = useRef<HTMLDivElement>(null);
  const railButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  /* the active scrub trigger — read by the rail's click-to-jump handler */
  const stRef = useRef<ScrollTrigger | null>(null);
  const snapSuspendedRef = useRef(false);
  const snapResumeTimerRef = useRef<number | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const closeLightbox = useCallback(() => setLightbox(null), []);
  /* Active slide index, mirrored from render()'s imperative scrub so the
     image-gating logic below (a plain render decision, not layout/paint)
     can read it without touching the opacity/transform writes themselves. */
  const [activeSlide, setActiveSlide] = useState(0);
  const activeIdxRef = useRef(0);
  /* Whether the desktop scrub ScrollTrigger is live — false on mobile /
     reduced-motion, where slides stack in normal flow and all should be
     eager. */
  const [scrubActive, setScrubActive] = useState(false);
  /* Which "Additional systems" row is expanded (one at a time).
     Click-only, on every tier. It was hover-driven on fine pointers,
     which is what made the rows fire by accident while scrolling — and
     the intent gating that fixed THAT introduced a worse problem: the
     open was gated on the scroll being idle, but Lenis emits `scroll`
     for ~1.95s after the last wheel tick, so a row refused to open for
     ~2.1s after you stopped scrolling. Hovering appeared broken, so
     clicking became the only reliable way in.

     A 364px panel carrying a description, three links and an image
     strip is reference content, not a preview — committing to it with
     a click is both honest and instantly learnable. That removes the
     dwell timer, the intent gates, the pin concept, and the two
     competing interaction models in one go. */
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [autoplayManuallyPaused, setAutoplayManuallyPaused] = useState(false);
  const [autoplayCompleted, setAutoplayCompleted] = useState(false);
  const [deckInView, setDeckInView] = useState(false);
  const [pointerInsideDeck, setPointerInsideDeck] = useState(false);
  const [deckHasFocus, setDeckHasFocus] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const interactionPauseTimerRef = useRef<number | null>(null);
  const projectCopy = pageBuilder ?? { eyebrow: "Projects", headingLead: "Selected", headingAccent: "Work" };
  const featuredProjects = projects.filter((project) => project.featured && (previewMode || project.published));
  const secondaryProjects = projects.filter((project) => !project.featured && (previewMode || project.published));

  /* NB: expanding a row used to change document height, which moved
     .sd-outro — and with it the boundary-0 CRT trigger — while scrollY
     stayed put, so a deferred ScrollTrigger.refresh() lived here to
     re-measure. The panel is now a flyout (absolute, out of flow; see
     evolution.css "Fine-pointer flyout"), so document height is
     constant and there is nothing to re-measure. */

  /* ── Entrance reveals (fade + rise) ──────────────────────────────
     IO-driven, fail-open: the hidden state only exists via the
     `data-io-armed` attribute this effect stamps — JS dead means
     nothing is ever hidden. The desktop scrub owns .cs-slide opacity
     per-tick, so slides are only armed on the natural-flow tiers;
     .more-work-item rows reveal on every tier (they sit below the
     scrub region in normal flow everywhere). */
  useEffect(() => {
    const root = sectionRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const naturalFlow =
      !scrubActive && !window.matchMedia(IMMERSIVE_SCROLL_MEDIA_QUERY).matches;
    const targets: HTMLElement[] = [
      ...root.querySelectorAll<HTMLElement>(".more-work-item"),
      ...(naturalFlow
        ? root.querySelectorAll<HTMLElement>(".cs-slide, .sd-header .ed-header")
        : []),
    ];
    if (!targets.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        /* Entries landing in the same batch stagger off each other */
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, batchIndex) => {
            const el = entry.target as HTMLElement;
            el.style.transitionDelay = `${batchIndex * 90}ms`;
            el.dataset.ioIn = "true";
            io.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    targets.forEach((el) => {
      el.dataset.ioArmed = "true";
      io.observe(el);
    });

    return () => {
      io.disconnect();
      targets.forEach((el) => {
        delete el.dataset.ioArmed;
        delete el.dataset.ioIn;
        el.style.removeProperty("transition-delay");
      });
    };
  }, [scrubActive, sectionRef, projects]);

  const suspendSnap = useCallback((fallbackMs: number) => {
    snapSuspendedRef.current = true;
    if (snapResumeTimerRef.current !== null) {
      window.clearTimeout(snapResumeTimerRef.current);
    }
    snapResumeTimerRef.current = window.setTimeout(() => {
      snapSuspendedRef.current = false;
      snapResumeTimerRef.current = null;
    }, fallbackMs);
  }, []);

  useEffect(() => () => {
    if (snapResumeTimerRef.current !== null) {
      window.clearTimeout(snapResumeTimerRef.current);
    }
    if (interactionPauseTimerRef.current !== null) {
      window.clearTimeout(interactionPauseTimerRef.current);
    }
  }, []);

  useEffect(() => {
    const exposeStaticDeck = () => {
      stRef.current?.kill();
      stRef.current = null;
      const section = sectionRef.current;
      if (section) {
        gsap.set(section, { clearProps: "opacity,pointerEvents" });
      }
      const track = trackRef.current;
      if (track) {
        track.dataset.scrubReady = "false";
        gsap.set(track.querySelectorAll(".cs-slide, .cs-text"), {
          clearProps: "opacity,transform,pointerEvents,visibility,willChange",
        });
      }
      setScrubActive(false);
      setActiveSlide(0);
      activeIdxRef.current = 0;
    };

    window.addEventListener(MOTION_FAILED_EVENT, exposeStaticDeck);
    return () =>
      window.removeEventListener(MOTION_FAILED_EVENT, exposeStaticDeck);
  }, [sectionRef]);

  useGSAP(() => {
    const track = trackRef.current;
    if (!track || !motionEnabled) return;

    const slides = gsap.utils.toArray<HTMLElement>(".cs-slide", track);
    const texts = slides.map((slide) => slide.querySelector<HTMLElement>(".cs-text"));
    const progress = track.querySelector<HTMLElement>(".cs-progress");
    const fill = track.querySelector<HTMLElement>(".cs-progress-fill");
    const knob = track.querySelector<HTMLElement>(".cs-progress-knob");
    if (slides.length !== N) return;

    const lastA = slides.map(() => -1);
    let progressWidth = 0;
    const measureProgress = () => {
      progressWidth = progress?.getBoundingClientRect().width ?? 0;
    };
    const resetPresentation = () => {
      track.dataset.scrubReady = "false";
      stRef.current = null;
      setScrubActive(false);
      gsap.set(slides, { clearProps: "opacity,pointerEvents" });
      texts.forEach((text) => {
        if (text) text.style.transform = "";
      });
      fill?.style.removeProperty("width");
      fill?.style.removeProperty("transform-origin");
      fill?.style.removeProperty("transform");
      knob?.style.removeProperty("transform");
      lastA.fill(-1);
    };

    /* p is the project position (0→2); scrollProgress remains the exact
       track phase (0→1), including the three reading holds. */
    const render = (p: number, scrollProgress: number) => {
      slides.forEach((slide, index) => {
        const nearness = Math.max(0, 1 - Math.abs(index - p));
        if (Math.abs(nearness - lastA[index]) < 0.001) return;
        lastA[index] = nearness;
        slide.style.opacity = nearness.toFixed(3);
        slide.style.pointerEvents = nearness > 0.5 ? "auto" : "none";

        const text = texts[index];
        if (text) {
          const textProgress = Math.max(0, Math.min(1, (nearness - 0.25) / 0.75));
          text.style.transform =
            `translate3d(0, ${((1 - textProgress) * 26).toFixed(1)}px, 0)`;
        }
      });

      const index = Math.round(p);
      if (index !== activeIdxRef.current) {
        activeIdxRef.current = index;
        setActiveSlide(index);
      }

      const percent = scrollProgress * 100;
      if (fill) fill.style.transform = `scaleX(${(percent / 100).toFixed(4)})`;
      if (knob) {
        knob.style.transform =
          `translate3d(${(progressWidth * scrollProgress).toFixed(2)}px, 0, 0) translateX(-50%)`;
      }
    };

    const mm = gsap.matchMedia();
    let cancelled = false;

    try {
      mm.add(
        IMMERSIVE_SCROLL_MEDIA_QUERY,
        () => {
          /* The data attribute turns on sticky/absolute enhancement CSS.
             Static document flow is the baseline if setup fails. */
          track.dataset.scrubReady = "true";
          setScrubActive(true);

          try {
            if (fill) {
              fill.style.width = "100%";
              fill.style.transformOrigin = "left center";
            }
            measureProgress();
            const renderProgress = (progress: number) =>
              render(projectPositionAt(progress), progress);
            const st = ScrollTrigger.create({
              trigger: track,
              start: "top top",
              end: "bottom bottom",
              invalidateOnRefresh: true,
              snap: {
                snapTo: (value) =>
                  snapSuspendedRef.current
                    ? value
                    : gsap.utils.snap(PROJECT_HOLDS.map((hold) => hold.midpoint), value),
                delay: 0.12,
                duration: { min: 0.15, max: 0.35 },
                ease: "power2.inOut",
              },
              onUpdate: (self) => renderProgress(self.progress),
              onRefresh: (self) => {
                measureProgress();
                renderProgress(self.progress);
              },
            });
            stRef.current = st;
            renderProgress(st.progress);

            return () => {
              st.kill();
              resetPresentation();
            };
          } catch {
            resetPresentation();
          }
        }
      );

      document.fonts?.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });
    } catch {
      resetPresentation();
    }

    return () => {
      cancelled = true;
      mm.revert();
      resetPresentation();
    };
  }, {
    scope: sectionRef,
    dependencies: [motionEnabled, projects],
    revertOnUpdate: true,
  });

  /* Jump to a project by scrolling to its position within the sticky track.
     Routed through the shared Lenis instance so it inherits the site's eased
     momentum (matching the {J} logo's power4.inOut feel). */
  const jumpTo = useCallback((requestedIndex: number, immediate = false) => {
    const index = Math.max(0, Math.min(N - 1, requestedIndex));
    const st = stRef.current;
    const lenis = getLenis();
    const t = st?.getTween(true);
    if (t && typeof t !== "number") t.kill();
    suspendSnap(immediate ? 240 : 1_800);
    const finishProgrammaticScroll = () => suspendSnap(180);

    if (!st) {
      setActiveSlide(index);
      activeIdxRef.current = index;
      const slide = trackRef.current?.querySelectorAll<HTMLElement>(".cs-slide")[index];
      if (!slide) return;

      if (lenis) {
        if (immediate) {
          lenis.scrollTo(slide, {
            immediate: true,
            force: true,
            offset: -96,
            onComplete: finishProgrammaticScroll,
          });
        } else {
          lenis.scrollTo(slide, {
            duration: 1,
            easing: power4InOut,
            offset: -96,
            onComplete: finishProgrammaticScroll,
          });
        }
      } else {
        slide.scrollIntoView({
          behavior: immediate ? "auto" : "smooth",
          block: "start",
        });
      }
      return;
    }

    const midpoint = PROJECT_HOLDS[index].midpoint;
    const target = st.start + midpoint * (st.end - st.start);
    if (lenis) {
      if (immediate) {
        lenis.scrollTo(target, {
          immediate: true,
          force: true,
          onComplete: finishProgrammaticScroll,
        });
      } else {
        lenis.scrollTo(target, {
          duration: 1.3,
          easing: power4InOut,
          onComplete: finishProgrammaticScroll,
        });
      }
    } else {
      window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
    }
  }, [suspendSnap]);

  const noteUserInteraction = useCallback(() => {
    setInteractionPaused(true);
    setAutoplayCompleted(false);
    if (interactionPauseTimerRef.current !== null) {
      window.clearTimeout(interactionPauseTimerRef.current);
    }
    interactionPauseTimerRef.current = window.setTimeout(() => {
      setInteractionPaused(false);
      interactionPauseTimerRef.current = null;
    }, AUTOPLAY_INTERACTION_PAUSE_MS);
  }, []);

  /* Autoplay follows the existing three featured-project thumbnail rail.
     The Additional systems list remains a separate section below it. */
  useEffect(() => {
    const viewport = trackRef.current?.querySelector<HTMLElement>(".cs-viewport");
    if (!viewport) return;

    const observer = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => setDeckInView(entry.isIntersecting), {
          threshold: 0.12,
        })
      : null;
    observer?.observe(viewport);

    const onPointerEnter = () => setPointerInsideDeck(true);
    const onPointerLeave = () => setPointerInsideDeck(false);
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".cs-autoplay-toggle")) return;
      setDeckHasFocus(true);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        const active = document.activeElement;
        const focusIsOnToggle = active instanceof Element && active.closest(".cs-autoplay-toggle");
        setDeckHasFocus(Boolean(active && viewport.contains(active) && !focusIsOnToggle));
      }, 0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
        noteUserInteraction();
      }
    };
    const onVisibilityChange = () => setDocumentVisible(document.visibilityState === "visible");

    viewport.addEventListener("pointerenter", onPointerEnter);
    viewport.addEventListener("pointerleave", onPointerLeave);
    viewport.addEventListener("focusin", onFocusIn);
    viewport.addEventListener("focusout", onFocusOut);
    viewport.addEventListener("wheel", noteUserInteraction, { passive: true });
    viewport.addEventListener("touchstart", noteUserInteraction, { passive: true });
    viewport.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    onVisibilityChange();

    return () => {
      observer?.disconnect();
      viewport.removeEventListener("pointerenter", onPointerEnter);
      viewport.removeEventListener("pointerleave", onPointerLeave);
      viewport.removeEventListener("focusin", onFocusIn);
      viewport.removeEventListener("focusout", onFocusOut);
      viewport.removeEventListener("wheel", noteUserInteraction);
      viewport.removeEventListener("touchstart", noteUserInteraction);
      viewport.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [noteUserInteraction]);

  useEffect(() => {
    if (
      !motionEnabled || !scrubActive || !stRef.current || featuredProjects.length !== N ||
      !deckInView || pointerInsideDeck || deckHasFocus || interactionPaused ||
      autoplayManuallyPaused || autoplayCompleted || !documentVisible || lightbox ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      new URLSearchParams(window.location.search).get("builder") === "1"
    ) return;

    if (activeSlide >= N - 1) {
      const completionTimer = window.setTimeout(() => setAutoplayCompleted(true), AUTOPLAY_DWELL_MS);
      return () => window.clearTimeout(completionTimer);
    }

    const timer = window.setTimeout(() => {
      const current = activeIdxRef.current;
      if (current >= N - 1) {
        setAutoplayCompleted(true);
        return;
      }
      jumpTo(current + 1, false);
    }, AUTOPLAY_DWELL_MS);

    return () => window.clearTimeout(timer);
  }, [
    activeSlide,
    autoplayCompleted,
    autoplayManuallyPaused,
    deckHasFocus,
    deckInView,
    documentVisible,
    featuredProjects.length,
    interactionPaused,
    jumpTo,
    lightbox,
    motionEnabled,
    pointerInsideDeck,
    scrubActive,
  ]);

  const onRailKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = index - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = index + 1;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = N - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const clamped = Math.max(0, Math.min(N - 1, nextIndex));
    noteUserInteraction();
    railButtonRefs.current[clamped]?.focus();
    jumpTo(clamped, true);
  };

  return (
    <section
      ref={sectionRef}
      className="sticky-deck-section"
      id="projects"
      data-builder-node="projects.section"
      style={{ opacity: 0, pointerEvents: "none" }}
    >
      {/* ── Section header — standalone full-viewport page.
             PIXEL-CAPTURED into the laptop's WebGL screen texture
             (app/assets-render/projects-header) and crossfaded into this
             DOM at the hero→projects handoff. Do not alter markup/copy. ── */}
      <div className="container sd-header" data-builder-node="projects.column.header">
        <header className="ed-header">
          <div className="ed-header-row">
            <span className="ed-eyebrow">{projectCopy.eyebrow}</span>
          </div>
          <h2 className="ed-heading ed-heading--indent" data-builder-node="projects.element.heading">
            {projectCopy.headingLead} <em>{projectCopy.headingAccent}</em>
          </h2>
        </header>
      </div>

      {/* ── Case-study stage ─────────────────────────────────────────────
             One project on screen at a time. Desktop holds the inner
             viewport with position:sticky and scrubs the active project;
             the thumbnail rail jumps on click. Mobile / reduced-motion
             fall back to a plain vertical stack (CSS), no scrub. ── */}
      <div
        ref={trackRef}
        id="projects-first-case-study"
        className="cs-track"
        data-scrub-ready={scrubActive ? "true" : "false"}
        style={{ "--cs-count": N } as React.CSSProperties}
      >
        <div
          className="chapter-marker chapter-marker--projects-landing"
          data-scroll-landing="projects"
          data-scroll-landing-clearance="none"
          aria-hidden="true"
        />
        <div
          className="chapter-marker chapter-marker--projects-spy"
          data-scroll-spy="projects"
          data-scroll-spy-clearance="none"
          aria-hidden="true"
        />
        <div className="cs-viewport">
          <span className="cs-ghost" aria-hidden="true">{pad(activeSlide + 1)}</span>

          <div className="cs-topbar">
            <span className="cs-eyebrow">Selected Work</span>
            <div className="cs-topbar-actions">
              <span className="cs-counter">
                <span className="cs-counter-cur">{pad(activeSlide + 1)}</span> / {pad(N)}
              </span>
              <button
                type="button"
                className="cs-autoplay-toggle"
                aria-label={autoplayCompleted ? "Replay featured projects" : autoplayManuallyPaused ? "Play featured projects" : "Pause featured projects"}
                aria-pressed={autoplayManuallyPaused || autoplayCompleted}
                disabled={!scrubActive || featuredProjects.length !== N}
                title="Autoplay covers the three featured projects. It pauses while you hover, scroll, focus the thumbnails, or open a project image."
                onClick={() => {
                  setPointerInsideDeck(false);
                  setDeckHasFocus(false);
                  if (autoplayCompleted) {
                    setAutoplayCompleted(false);
                    setAutoplayManuallyPaused(false);
                    jumpTo(0, false);
                  } else {
                    setAutoplayManuallyPaused((paused) => !paused);
                  }
                }}
              >
                <span aria-hidden="true">{autoplayManuallyPaused || autoplayCompleted ? "▶" : "Ⅱ"}</span>
                {autoplayCompleted ? "Replay" : autoplayManuallyPaused ? "Play" : "Pause"}
              </button>
            </div>
          </div>

          <div className="cs-stagebox">
            {featuredProjects.map((project, i) => {
              const hue = hueOf(project.id);
              const eager = !scrubActive || Math.abs(i - activeSlide) <= 1;
              return (
                <ProjectSlide
                  key={project.id}
                  project={project}
                  index={i}
                  hue={hue}
                  eager={eager}
                  active={i === activeSlide}
                  scrubActive={scrubActive}
                  caseStudyHref={`/work/${project.id}${previewMode ? "?preview=1" : ""}`}
                  onOpen={(start) =>
                    setLightbox({
                      items: getProjectMedia(project),
                      title: project.title,
                      hue,
                      start,
                    })
                  }
                />
              );
            })}
          </div>

          {/* Progress rail + clickable thumbnails */}
          <div className="cs-progress" aria-hidden="true">
            <div className="cs-progress-fill" />
            <div className="cs-progress-knob" />
          </div>

          <nav className="cs-rail" aria-label="Jump to project">
            {featuredProjects.map((project, i) => (
              <button
                key={project.id}
                ref={(node) => {
                  railButtonRefs.current[i] = node;
                }}
                type="button"
                className={`cs-thumb${i === activeSlide ? " is-active" : ""}`}
                onClick={(event) => {
                  noteUserInteraction();
                  jumpTo(i, event.detail === 0);
                }}
                onKeyDown={(event) => onRailKeyDown(event, i)}
                aria-label={`Go to ${project.title}`}
                aria-controls={`project-${project.id}`}
                aria-current={i === activeSlide ? "true" : undefined}
              >
                <span className="cs-thumb-num mono">{pad(i + 1)}</span>
                <span className="cs-thumb-name">{project.title}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="more-work">
        <div className="container">
          <header className="more-work-header">
            <span className="ed-eyebrow">More work</span>
            <h3>Additional systems</h3>
          </header>
          <div className="more-work-list">
            {secondaryProjects.map((project, index) => {
              const links =
                (project as { links?: readonly { label: string; href: string }[] }).links ??
                [{ label: "View Source", href: project.github }];
              const expanded = expandedId === project.id;
              const panelId = `more-work-panel-${project.id}`;
              /* Only the first few tiles render inline; the rest are one
                 click away in the lightbox. Eight tiles meant 2804px of
                 content behind a native scrollbar inside a 1043px strip,
                 and eight image requests the moment a row first opened. */
              const galleryMedia = getProjectMedia(project);
              const inlineImages = galleryMedia.slice(0, INLINE_TILES);
              const overflowCount = galleryMedia.length - inlineImages.length;
              const openLightbox = (start: number) => {
                setLightbox({
                  items: galleryMedia,
                  title: project.title,
                  hue: hueOf(project.id),
                  start,
                });
              };
              return (
                <article
                  className={`more-work-item${expanded ? " is-expanded" : ""}`}
                  key={project.id}
                >
                  <button
                    type="button"
                    className="more-work-row"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setExpandedId(expanded ? null : project.id)}
                  >
                    <span className="more-work-index mono">{pad(index + 4)}</span>
                    <span className="more-work-title">
                      <h4>{project.title}</h4>
                      <p>{project.subtitle}</p>
                    </span>
                    <strong>{project.metric}</strong>
                    <span className="more-work-chevron" aria-hidden="true">+</span>
                  </button>

                  <div id={panelId} className="more-work-panel">
                    <div className="more-work-panel-inner">
                      <p className="more-work-desc">{project.description}</p>
                      <p className="more-work-tech mono">{project.tech}</p>
                      <div className="more-work-links">
                        <a href={`/work/${project.id}${previewMode ? "?preview=1" : ""}`}>
                          <span>Read case study</span>
                          <ArrowUpRightIcon />
                        </a>
                        {links.map((link) => (
                          <a
                            key={link.href}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{link.label}</span>
                            <ArrowUpRightIcon />
                          </a>
                        ))}
                      </div>
                      <div className="more-work-strip">
                        {inlineImages.map((item, imageIndex) => {
                          const alt = item.alt || project.title;
                          return (
                            <button
                              key={item.id || item.src}
                              type="button"
                              className="more-work-thumb"
                              aria-label={`View ${alt} enlarged`}
                              onClick={(event) => {
                                /* The row header owns expand/collapse — keep the
                                   click from bubbling or the disclosure closes
                                   underneath the lightbox. */
                                event.stopPropagation();
                                openLightbox(imageIndex);
                              }}
                            >
                              {/* sizes matches the fixed tile width exactly —
                                  the previous 240px against a width:auto tile
                                  made 7.2:1 diagrams render ~1085px from a
                                  ~256px source (the blur). */}
                              {item.type === "image" ? (
                                <Image
                                  src={item.src}
                                  alt={alt}
                                  width={680}
                                  height={300}
                                  quality={95}
                                  loading="lazy"
                                  sizes="(max-width: 900px) 260px, 290px"
                                />
                              ) : (
                                <span className="more-work-video-thumb">
                                  <video src={item.src} poster={item.poster} muted playsInline preload="metadata" />
                                  <span aria-hidden="true">▶</span>
                                </span>
                              )}
                            </button>
                          );
                        })}

                        {overflowCount > 0 && (
                          <button
                            type="button"
                            className="more-work-more"
                            aria-label={`View all ${galleryMedia.length} media items of ${project.title}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              openLightbox(0);
                            }}
                          >
                            <span className="more-work-more-count mono">
                              +{overflowCount}
                            </span>
                            <span>more</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Outro / CTA — boundary 0 starts when this block's bottom edge
             crosses the viewport center. The remaining outro runway carries
             the CRT wipe through to completion by the time Building reaches
             the top. ── */}
      <div className="sd-outro">
        <div className="container sd-cta">
          <p>Explore more of my development work.</p>
          <a
            href="https://github.com/nemozxcv?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
            id="projects-cta-btn"
          >
            <HoverScrambleText text="Visit GitHub profile" />
          </a>
        </div>
      </div>

      {lightbox && <Lightbox {...lightbox} onClose={closeLightbox} />}
    </section>
  );
}
