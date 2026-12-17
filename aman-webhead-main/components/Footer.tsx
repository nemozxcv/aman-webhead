"use client";

import { useEffect, useState } from "react";
import gsap from "gsap";
import ScrollToPlugin from "gsap/ScrollToPlugin";
import { HoverScrambleText } from "./ui/HoverScrambleText";
import BrandLogo from "./BrandLogo";
import { getLenis } from "../lib/lenisInstance";
import { power4InOut } from "../lib/scrollTarget";
import type { SiteProfile } from "../lib/site-content-types";

gsap.registerPlugin(ScrollToPlugin);

/* ─────────────────────────────────────────────────────────────────────
   Footer — a quiet, classy sign-off, not a marketing block.

   Three balanced zones on a 1fr/auto/1fr grid (the {A} monogram doubles as
   back-to-top, the status line is dead-centered, the stack credit sits
   right), over a quiet copyright sub-row. Surface is a touch darker than
   --surface-0 so it reads as the floor of the page.
   ───────────────────────────────────────────────────────────────────── */

/** Formats the viewer's local time as  HH:MM:SS GMT±H:MM */
function formatLocalTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");

  const offsetMins = -d.getTimezoneOffset(); // getTimezoneOffset returns inverse
  const sign = offsetMins >= 0 ? "+" : "-";
  const absH = Math.floor(Math.abs(offsetMins) / 60);
  const absM = Math.abs(offsetMins) % 60;
  const gmtOffset =
    absM === 0
      ? `GMT${sign}${absH}`
      : `GMT${sign}${absH}:${String(absM).padStart(2, "0")}`;

  return `${hh}:${mm}:${ss} ${gmtOffset}`;
}

function LocalClock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    // Defer the first tick out of the effect body (avoids a synchronous
    // setState cascade), then tick every second.
    const tick = () => setTime(formatLocalTime(new Date()));
    const raf = requestAnimationFrame(tick);
    const id = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, []);

  // Avoid hydration mismatch — render nothing on first server pass
  if (time === null) return null;

  return (
    <span className="footer-clock" aria-label="Your local time" aria-live="off">
      {time}
    </span>
  );
}

export default function Footer({ profile, stackLine = "WordPress · Shopify · React · GSAP" }: { profile: SiteProfile; stackLine?: string }) {
  const backToTop = () => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { duration: 1.3, easing: power4InOut, force: true, lock: true });
    else gsap.to(window, { scrollTo: { y: 0 }, duration: 1.5, ease: "power4.inOut" });
  };

  return (
    <footer className="site-footer" id="footer" data-builder-node="footer.section">
      <div className="footer-row" data-builder-node="footer.column.row">
        <button type="button" className="footer-logo" onClick={backToTop} aria-label="Back to top">
          <BrandLogo alt="" />
        </button>

        <span className="footer-status">
          <span className="footer-dot" aria-hidden="true" />
          Building digital experiences from {profile.location}
        </span>

        <span className="footer-stack" data-builder-node="footer.element.stack">
          <HoverScrambleText text={stackLine} />
        </span>
      </div>

      <nav className="footer-navigation" aria-label="Footer navigation">
        <a href="/#projects">Work</a>
        <a href="/about">About</a>
        <a href="/experience">Experience</a>
        <a href="/services">Services</a>
        <a href="/contact">Contact</a>
      </nav>
      <div className="footer-sub">
        <span>© {new Date().getFullYear()} {profile.fullName} · AmanWebHead</span>
        <LocalClock />
      </div>
    </footer>
  );
}
