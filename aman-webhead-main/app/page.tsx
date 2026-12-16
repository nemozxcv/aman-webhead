"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import ScrollToPlugin from "gsap/ScrollToPlugin";
import ScrollTrigger from "gsap/ScrollTrigger";
import AboutSection from "../components/AboutSection";
import ContactSection from "../components/ContactSection";
import BrandLogo from "../components/BrandLogo";
import Footer from "../components/Footer";
import EditorPreviewBridge from "../components/EditorPreviewBridge";
import HeadlineReveal from "../components/HeadlineReveal";
import HeroSection from "../components/HeroSection";
import StaticPreLoader from "../components/StaticPreLoader";
import InViewMount from "../components/InViewMount";
import PipelineGrid from "../components/PipelineGrid";
import ScrollVelocitySkew from "../components/ScrollVelocitySkew";
import SpatialSection from "../components/SpatialSection";
import StackTransitions from "../components/StackTransitions";
import StickyDeckSection from "../components/StickyDeckSection";
import { HoverScrambleText } from "../components/ui/HoverScrambleText";
import { DEFAULT_PROJECTS } from "../lib/project-defaults";
import type { ProjectContent } from "../lib/project-types";
import { DEFAULT_SITE_CONTENT } from "../lib/site-content-defaults";
import { buildPageBuilderCss } from "../lib/page-builder-css";
import type { SiteContent } from "../lib/site-content-types";
import { burnControls } from "../lib/burnControls";
import { getLenis } from "../lib/lenisInstance";
import {
  resolveMotionEnvironment,
  subscribeMotionEnvironment,
  type MotionEnvironment,
} from "../lib/motionEnvironment";
import {
  getScrollTargetY,
  measureNavClearance,
  observeScrollTargets,
  power4InOut,
  refreshScrollTargets,
} from "../lib/scrollTarget";
import { trapFocus } from "../lib/trapFocus";
import { MOTION_FAILED_EVENT } from "../lib/motionEvents";

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

const SECTION_TRACK_ITEMS = ["projects", "skills", "about", "contact"] as const;

const CHAPTER_TARGETS = [
  "projects",
  "currently-building",
  "skills",
  "about",
  "contact",
] as const;

const FAILURE_CLEAR_TARGETS = [
  ".stack-section",
  ".cs-viewport",
  ".cs-slide",
  ".sp-content",
  ".sp-reveal",
  "[data-chapter-heading]",
  "[data-chapter-body]",
  "[data-building-card]",
  "[data-circuit-draw]",
  "[data-circuit-glow]",
  ".about-sticky",
  ".about-split-container",
  ".about-terminal-wrap",
  ".contact-sticky",
  ".contact-links",
  ".contact-link",
  ".contact-mask",
  ".stack-veil",
  ".reveal-word",
  ".name-part-1",
  ".name-part-2",
  ".hero-tagline",
  ".hero-sub",
  /* The coarse-pointer name-split scrub fades this container to 0 on
     exit; fail-open must restore it or the hero CTAs stay hidden. */
  ".hero-sub-content",
  ".hero-buttons",
].join(",");

const GravityPit = dynamic(() => import("../components/GravityPit"), {
  ssr: false,
});
const PreLoader = dynamic(() => import("../components/PreLoader"), {
  ssr: false,
});

export default function Home() {
  const [environment, setEnvironment] = useState<MotionEnvironment | null>(null);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [projects, setProjects] = useState<ProjectContent[]>(DEFAULT_PROJECTS);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [previewMode, setPreviewMode] = useState(false);
  const livePreviewUpdateReceivedRef = useRef(false);
  const portfolioSectionRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const mobileMenuCloseRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const navigationActiveRef = useRef(false);
  const motionFailedRef = useRef(false);
  const desktopScrub = environment?.desktopScrub ?? false;

  useEffect(() => {
    let active = true;
    const wantsPreview = new URLSearchParams(window.location.search).get("preview") === "1";
    const projectsEndpoint = wantsPreview ? "/api/projects?preview=1" : "/api/projects";
    fetch(projectsEndpoint, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load CMS project content.");
        return response.json() as Promise<{ projects: ProjectContent[]; preview?: boolean }>;
      })
      .then((result) => {
        if (active && Array.isArray(result.projects) && result.projects.length >= 3) {
          setProjects(result.projects);
        }
        if (active) setPreviewMode(result.preview === true);
      })
      .catch(() => {
        // The bundled project data remains the safe public fallback.
        if (active) setPreviewMode(false);
      });

    fetch(wantsPreview ? "/api/site-content?preview=1" : "/api/site-content", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load CMS site content.");
        return response.json() as Promise<{ content: SiteContent }>;
      })
      .then((result) => {
        if (active && result.content && !livePreviewUpdateReceivedRef.current) setSiteContent(result.content);
      })
      .catch(() => {
        // The bundled site content remains the safe public fallback.
      });

    if (wantsPreview) {
      fetch("/api/site-settings?preview=1", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("Preview settings are not available.");
          return response.json() as Promise<{ settings: { pageTitle: string; metaDescription: string }; preview?: boolean }>;
        })
        .then((result) => {
          if (!active || result.preview !== true) return;
          document.title = result.settings.pageTitle;
          const description = document.querySelector('meta[name="description"]');
          description?.setAttribute("content", result.settings.metaDescription);
        })
        .catch(() => undefined);
    }

    return () => { active = false; };
  }, []);

  // The editor iframe can deliver unsaved CMS state after authentication.
  // Apply it only to this page instance; it is never written to public storage.
  useEffect(() => {
    const onLivePreviewContent = (event: Event) => {
      const nextContent = (event as CustomEvent<unknown>).detail;
      if (!nextContent || typeof nextContent !== "object" || Array.isArray(nextContent)) return;
      const candidate = nextContent as Partial<SiteContent>;
      if (!candidate.profile || !candidate.contact || !candidate.pageBuilder || !Array.isArray(candidate.skills)) return;
      livePreviewUpdateReceivedRef.current = true;
      setSiteContent(candidate as SiteContent);
    };

    window.addEventListener("amanwebhead:preview-content-update", onLivePreviewContent);
    return () => window.removeEventListener("amanwebhead:preview-content-update", onLivePreviewContent);
  }, []);

  const failOpen = useCallback(() => {
    if (motionFailedRef.current) return;
    motionFailedRef.current = true;
    const root = document.documentElement;
    root.dataset.motionReady = "failed";
    delete root.dataset.burnActive;

    try {
      burnControls.setActive(false);
      burnControls.setProgress(0);
      burnControls.invalidate();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      gsap.killTweensOf(FAILURE_CLEAR_TARGETS);
      gsap.set(FAILURE_CLEAR_TARGETS, {
        clearProps:
          "opacity,transform,filter,clipPath,visibility,pointerEvents,willChange,strokeDasharray,strokeDashoffset",
      });
    } catch {
      // The CSS failure contract still exposes the complete natural-flow page.
    }
  }, []);

  /*
   * Real touch devices use the natural-flow version of the homepage.
   * The mobile ScrollTrigger/300svh hero choreography is optional polish;
   * it must never be allowed to take down the page after the preloader
   * hands off. On coarse pointers, use the existing global fail-open path
   * so every section reveals its static content and all ScrollTriggers are
   * killed before motion-ready CSS can activate the pinned mobile runway.
   * Desktop behavior remains unchanged.
   */
  const handlePreloaderComplete = useCallback(() => {
    if (environment?.coarsePointer) {
      window.dispatchEvent(new Event(MOTION_FAILED_EVENT));
    }
    setPreloaderDone(true);
  }, [environment?.coarsePointer]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motionReady = "false";

    const onMotionFailure = () => failOpen();
    window.addEventListener(MOTION_FAILED_EVENT, onMotionFailure);

    const unsubscribe = subscribeMotionEnvironment(setEnvironment, {
      debounceAll: true,
      watchOrientation: true,
    });

    return () => {
      unsubscribe();
      window.removeEventListener(MOTION_FAILED_EVENT, onMotionFailure);
      delete root.dataset.motionReady;
      root.style.removeProperty("--nav-clearance");
    };
  }, [failOpen]);

  /* No-WebGL desktop: the immersive media query still matches, but the
     laptop scrub — the only thing that reveals #projects at desktop
     widths — can never mount. Fail open immediately so the natural-flow
     contract (poster hero, everything visible) takes over instead of the
     pinned runways activating around content nothing will ever reveal. */
  useEffect(() => {
    if (!environment || !environment.desktopScrub || environment.webglAvailable) {
      return;
    }
    /* Confirm before failing open: a cold GPU process can make the very
       first WebGL probe fail transiently (seen under e2e load), and
       fail-open latches permanently. Re-probe after a beat and only
       dispatch if WebGL is genuinely unavailable. Dispatch (rather than
       call failOpen directly) so every component's own listener also
       runs — StickyDeckSection's exposeStaticDeck is what clears
       #projects' inline hidden state. */
    const timer = window.setTimeout(() => {
      const recheck = resolveMotionEnvironment();
      if (recheck.desktopScrub && !recheck.webglAvailable) {
        window.dispatchEvent(new Event(MOTION_FAILED_EVENT));
      }
    }, 1_200);
    return () => window.clearTimeout(timer);
  }, [environment]);

  useEffect(() => {
    const root = document.documentElement;
    const nav = document.getElementById("navbar");
    let frame = 0;

    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty(
          "--nav-clearance",
          `${measureNavClearance(nav)}px`,
        );
      });
    };

    const observer =
      nav && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (nav) observer?.observe(nav);
    window.addEventListener("resize", measure, { passive: true });
    void document.fonts?.ready.then(measure).catch(() => undefined);
    measure();

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const refreshTargets = () => {
      getLenis()?.resize();
      refreshScrollTargets(CHAPTER_TARGETS);
    };
    const stopObserving = observeScrollTargets();

    ScrollTrigger.addEventListener("refresh", refreshTargets);
    window.addEventListener("load", refreshTargets);
    window.addEventListener("orientationchange", refreshTargets);
    refreshTargets();

    return () => {
      ScrollTrigger.removeEventListener("refresh", refreshTargets);
      window.removeEventListener("load", refreshTargets);
      window.removeEventListener("orientationchange", refreshTargets);
      stopObserving();
    };
  }, []);

  useEffect(() => {
    if (!environment || !preloaderDone || motionFailedRef.current) return;

    let firstFrame = 0;

    try {
      firstFrame = requestAnimationFrame(() => {
        if (motionFailedRef.current) return;
        document.documentElement.dataset.motionReady = "true";
        /* Force the named runway styles to resolve before either Lenis or
           ScrollTrigger snapshots the new document height. */
        void document.documentElement.scrollHeight;
        getLenis()?.resize();
        ScrollTrigger.refresh();
        refreshScrollTargets(CHAPTER_TARGETS);
      });
    } catch {
      failOpen();
    }

    return () => {
      cancelAnimationFrame(firstFrame);
    };
  }, [environment, failOpen, preloaderDone]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const menu = mobileMenuRef.current;
    const toggle = mobileToggleRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const lenis = getLenis();
    const previousRootOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    lenis?.stop();

    const focusMenuEntry = () => {
      if (menu?.getAttribute("aria-hidden") === "false") {
        mobileMenuCloseRef.current?.focus({ preventScroll: true });
      }
    };

    focusMenuEntry();
    let focusFrame = requestAnimationFrame(() => {
      focusFrame = requestAnimationFrame(() => {
        focusMenuEntry();
      });
    });
    const focusTimer = window.setTimeout(focusMenuEntry, 450);
    const onMenuTransitionEnd = (event: TransitionEvent) => {
      if (event.target === menu && (event.propertyName === "opacity" || event.propertyName === "transform")) {
        focusMenuEntry();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMenuOpen(false);
      }
    };

    const releaseFocusTrap = menu ? trapFocus(menu) : () => undefined;
    menu?.addEventListener("transitionend", onMenuTransitionEnd);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.clearTimeout(focusTimer);
      menu?.removeEventListener("transitionend", onMenuTransitionEnd);
      document.removeEventListener("keydown", onKeyDown);
      releaseFocusTrap();
      document.documentElement.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousBodyOverflow;
      lenis?.start();
      (previousFocus ?? toggle)?.focus({ preventScroll: true });
    };
  }, [isMenuOpen]);

  const cancelNavigation = useCallback(() => {
    if (!navigationActiveRef.current) return;
    navigationActiveRef.current = false;
    const lenis = getLenis();
    lenis?.scrollTo(window.scrollY, {
      immediate: true,
      force: true,
      lock: false,
    });
    gsap.killTweensOf(window);
  }, []);

  useEffect(() => {
    const pointerOptions: AddEventListenerOptions = {
      capture: true,
      passive: true,
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        [
          "ArrowDown",
          "ArrowUp",
          "PageDown",
          "PageUp",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      ) {
        cancelNavigation();
      }
    };

    window.addEventListener("wheel", cancelNavigation, pointerOptions);
    window.addEventListener("touchstart", cancelNavigation, pointerOptions);
    window.addEventListener("pointerdown", cancelNavigation, pointerOptions);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("wheel", cancelNavigation, true);
      window.removeEventListener("touchstart", cancelNavigation, true);
      window.removeEventListener("pointerdown", cancelNavigation, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [cancelNavigation]);

  const sectionTargetY = useCallback((id: string): number | null => {
    getLenis()?.resize();
    const snapshot = refreshScrollTargets([id]);
    return snapshot.targets.get(id)?.landingY ?? getScrollTargetY(id, "landing");
  }, []);

  const travelTo = useCallback(
    (targetY: number, immediate: boolean) => {
      cancelNavigation();
      const y = Math.max(0, targetY);
      const lenis = getLenis();
      lenis?.resize();

      if (immediate || environment?.reducedMotion) {
        if (lenis) {
          lenis.scrollTo(y, { immediate: true, force: true, lock: false });
        } else {
          window.scrollTo({ top: y, behavior: "auto" });
        }
        return;
      }

      navigationActiveRef.current = true;
      if (lenis) {
        lenis.scrollTo(y, {
          duration: 1.3,
          easing: power4InOut,
          force: true,
          lock: false,
          onComplete: () => {
            navigationActiveRef.current = false;
          },
        });
      } else {
        window.scrollTo({ top: y, behavior: "smooth" });
        window.setTimeout(() => {
          navigationActiveRef.current = false;
        }, 1400);
      }
    },
    [cancelNavigation, environment?.reducedMotion],
  );

  const goToSection = useCallback(
    (event: ReactMouseEvent<HTMLElement>, id: string) => {
      event.preventDefault();
      const target = sectionTargetY(id);
      if (target == null) return;
      const immediate = event.detail === 0;
      const execute = () => travelTo(target, immediate);

      if (isMenuOpen) {
        setIsMenuOpen(false);
        requestAnimationFrame(() => requestAnimationFrame(execute));
      } else {
        execute();
      }
    },
    [isMenuOpen, sectionTargetY, travelTo],
  );

  useEffect(() => {
    let frame = 0;
    const updateActiveSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY + 1;
        let current = "";

        for (const id of SECTION_TRACK_ITEMS) {
          const threshold = getScrollTargetY(id, "spy");
          if (threshold != null && y >= threshold) current = id;
        }

        if (
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4
        ) {
          current = "contact";
        }
        setActiveId(current);
      });
    };

    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection, { passive: true });
    updateActiveSection();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, [environment]);

  const pageBuilderCss = buildPageBuilderCss(siteContent.pageBuilder);
  const builderCopy = siteContent.pageBuilder.copy;

  // Keep generated page-builder CSS outside React's reconciled child tree.
  // React/Next may relocate style resources; managing this node explicitly in
  // document.head avoids reconciliation against a node moved by the runtime.
  useEffect(() => {
    const styleId = "amanwebhead-page-builder-styles";
    let style = document.getElementById(styleId) as HTMLStyleElement | null;

    if (!pageBuilderCss) {
      style?.remove();
      return;
    }

    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }

    style.textContent = pageBuilderCss;

    return () => {
      // Do not remove here: page content updates can immediately re-run this
      // effect. The next effect owns updating/removing the same stable node.
    };
  }, [pageBuilderCss]);

  return (
    <>
      <EditorPreviewBridge />
      {/* Server-rendered preloader mask — present in the raw HTML from the
          first byte so it covers the hero BEFORE any JS runs (PreLoader is
          dynamic/ssr:false and mounts only after hydration). PreLoader removes
          it once its own overlay has painted, so there's never a hero flash.
          Lives here (not the root layout) so non-home routes are never
          covered by it. */}
      {!preloaderDone ? (
        <div
          id="preloader-mask"
          aria-hidden="true"
          style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#0D0B09" }}
        />
      ) : null}
      {previewMode ? (
        <div className="portfolio-preview-banner" role="status">
          <span>ADMIN PREVIEW · UNPUBLISHED CONTENT VISIBLE</span>
          <a href="/">Exit preview ↗</a>
        </div>
      ) : null}
      {environment ? (
        environment.coarsePointer ||
        environment.reducedMotion ||
        !environment.desktopScrub ||
        !environment.stageViewport ||
        !environment.webglAvailable ? (
          <StaticPreLoader onComplete={handlePreloaderComplete} />
        ) : (
          <PreLoader onComplete={handlePreloaderComplete} />
        )
      ) : null}
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <nav
        className="nav"
        id="navbar"
        aria-label="Primary navigation"
        inert={isMenuOpen}
      >
        <div className="nav-inner">
          <a
            href="#hero"
            className="nav-logo"
            id="nav-logo"
            aria-label="AmanWebHead home"
            onClick={(event) => {
              event.preventDefault();
              travelTo(0, event.detail === 0);
            }}
          >
            <BrandLogo alt="" priority />
          </a>

          <ul className="nav-links">
            <li>
              <a
                href={previewMode ? "/?preview=1#projects" : "/#projects"}
                className={activeId === "projects" ? "is-active" : ""}
                aria-current={activeId === "projects" ? "location" : undefined}
                onClick={(event) => goToSection(event, "projects")}
              >
                <HoverScrambleText text="Work" />
              </a>
            </li>
            <li>
              <a
                href={previewMode ? "/about?preview=1" : "/about"}
                className={activeId === "about" ? "is-active" : ""}
              >
                <HoverScrambleText text="About" />
              </a>
            </li>
            <li>
              <a href={previewMode ? "/experience?preview=1" : "/experience"}>
                <HoverScrambleText text="Experience" />
              </a>
            </li>
            <li>
              <a href={previewMode ? "/services?preview=1" : "/services"}>
                <HoverScrambleText text="Services" />
              </a>
            </li>
            <li>
              <a
                href={previewMode ? "/?preview=1#contact" : "/#contact"}
                className={activeId === "contact" ? "is-active" : ""}
                aria-current={activeId === "contact" ? "location" : undefined}
                onClick={(event) => goToSection(event, "contact")}
              >
                <HoverScrambleText text="Contact" />
              </a>
            </li>
          </ul>

          <a
            href={siteContent.contact.resumePath}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-resume"
            id="nav-resume-btn"
          >
            <HoverScrambleText text="Resume" />
            <span className="nav-resume-arrow" aria-hidden="true">
              ↗
            </span>
          </a>

          <button
            ref={mobileToggleRef}
            className="mobile-toggle"
            id="mobile-toggle"
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>

      <div
        ref={mobileMenuRef}
        className={`mobile-menu${isMenuOpen ? " open" : ""}`}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!isMenuOpen}
        inert={!isMenuOpen}
      >
        <button
          ref={mobileMenuCloseRef}
          className="mobile-menu-close"
          type="button"
          aria-label="Close menu"
          onClick={() => setIsMenuOpen(false)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>

        <a
          href={previewMode ? "/?preview=1#projects" : "/#projects"}
          className={activeId === "projects" ? "is-active" : ""}
          onClick={(event) => goToSection(event, "projects")}
        >
          Work
        </a>
        <a
          href={previewMode ? "/about?preview=1" : "/about"}
          onClick={() => setIsMenuOpen(false)}
        >
          About
        </a>
        <a
          href={previewMode ? "/experience?preview=1" : "/experience"}
          onClick={() => setIsMenuOpen(false)}
        >
          Experience
        </a>
        <a
          href={previewMode ? "/services?preview=1" : "/services"}
          onClick={() => setIsMenuOpen(false)}
        >
          Services
        </a>
        <a
          href={previewMode ? "/?preview=1#contact" : "/#contact"}
          className={activeId === "contact" ? "is-active" : ""}
          onClick={(event) => goToSection(event, "contact")}
        >
          Contact
        </a>

        <a
          href={siteContent.contact.resumePath}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setIsMenuOpen(false)}
        >
          Resume ↗
        </a>
      </div>

      <main id="main-content" tabIndex={-1} inert={isMenuOpen}>
        <HeroSection
          animate={preloaderDone}
          environment={environment ?? undefined}
          motionEnabled={desktopScrub}
          portfolioSectionRef={portfolioSectionRef}
          profile={siteContent.profile}
          contact={siteContent.contact}
          pageBuilder={builderCopy.hero}
        />

        <div className="stack-section" data-stack>
          <StickyDeckSection
            portfolioSectionRef={portfolioSectionRef}
            motionEnabled={desktopScrub}
            projects={projects}
            previewMode={previewMode}
            pageBuilder={builderCopy.projects}
          />
        </div>

        <div
          className="stack-section stack-section--building"
          data-stack
          style={{ zIndex: 2 }}
        >
          <SpatialSection id="currently-building" chapter="building">
            <div className="container" data-builder-node="disciplines.section">
              <header
                className="ed-header"
                data-builder-node="disciplines.element.heading"
                data-chapter-heading
                style={{ marginBottom: "56px" }}
              >
                <div className="ed-header-row sp-reveal">
                  <span className="ed-eyebrow">{builderCopy.disciplines.eyebrow}</span>
                  <span className="ed-meta mono">{builderCopy.disciplines.meta}</span>
                </div>
                <h2 className="ed-heading ed-heading--md sp-reveal">
                  {builderCopy.disciplines.headingLead} <em>{builderCopy.disciplines.headingAccent}</em>
                </h2>
              </header>
              <div data-builder-node="disciplines.column.grid"><PipelineGrid items={siteContent.disciplines} /></div>
            </div>
          </SpatialSection>
          <div className="stack-veil" aria-hidden="true" />
        </div>

        <div
          className="stack-section stack-section--skills"
          data-stack
          style={{ zIndex: 3 }}
        >
          <SpatialSection
            id="skills"
            chapter="skills"
            className="skills-spatial"
          >
            <div className="container" data-builder-node="skills.section">
              <header
                className="ed-header"
                data-builder-node="skills.element.heading"
                data-chapter-heading
                style={{ marginBottom: "20px" }}
              >
                <div className="ed-header-row sp-reveal">
                  <span className="ed-eyebrow">{builderCopy.skills.eyebrow}</span>
                  <span className="ed-meta mono">{builderCopy.skills.meta}</span>
                </div>
                <h2 className="ed-heading ed-heading--md sp-reveal">
                  {builderCopy.skills.headingLead} <em>{builderCopy.skills.headingAccent}</em>
                </h2>
              </header>

              <p
                className="sp-reveal"
                data-builder-node="skills.element.description"
                style={{
                  color: "var(--ink-2)",
                  marginBottom: "20px",
                  fontFamily: "var(--font-jakarta)",
                  fontSize: "15px",
                  letterSpacing: "-0.01em",
                }}
              >
                {builderCopy.skills.description}
              </p>

              <div className="sp-reveal" data-chapter-body>
                {environment === null ? null : (
                  <InViewMount minHeight={420}>
                    <GravityPit pills={siteContent.skills} />
                  </InViewMount>
                )}
              </div>
            </div>
          </SpatialSection>
          <div className="stack-veil" aria-hidden="true" />
        </div>

        <div
          className="stack-section stack-section--about"
          data-stack
          style={{ zIndex: 6 }}
        >
          <AboutSection content={siteContent} />
          <div className="stack-veil" aria-hidden="true" />
        </div>

        <div
          className="stack-section contact-runway"
          data-stack
          style={{ zIndex: 5 }}
        >
          <div
            className="chapter-marker chapter-marker--contact-spy"
            data-scroll-spy="contact"
            data-scroll-spy-clearance="none"
            aria-hidden="true"
          />
          <div
            className="chapter-marker chapter-marker--contact-landing"
            data-scroll-landing="contact"
            data-scroll-landing-clearance="none"
            aria-hidden="true"
          />
          <div className="contact-sticky">
            <ContactSection animate={preloaderDone} contact={siteContent.contact} />
          </div>
          <div className="stack-veil" aria-hidden="true" />
        </div>
      </main>

      <Footer profile={siteContent.profile} stackLine={builderCopy.footer.stackLine} />
      <StackTransitions />
      <HeadlineReveal />
      <ScrollVelocitySkew />
    </>
  );
}
