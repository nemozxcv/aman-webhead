"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getLenis } from "../lib/lenisInstance";

const BOOT_LINES = [
  "> DEVICE PROFILE DETECTED ... [OK]",
  "> INITIALISING RESPONSIVE INTERFACE ... [OK]",
  "> LOADING PORTFOLIO CONTENT ... [OK]",
  "> SYSTEM READY. [OK]",
];

const TERMINAL_STYLE: CSSProperties = {
  position: "absolute",
  left: "max(18px, env(safe-area-inset-left))",
  bottom: "max(18px, env(safe-area-inset-bottom))",
  zIndex: 2,
  display: "flex",
  flexDirection: "column",
  gap: "3px",
  maxWidth: "min(88vw, 560px)",
  fontFamily: "var(--font-jetbrains), monospace",
  fontSize: "10px",
  lineHeight: 1.55,
  letterSpacing: "0.035em",
  textTransform: "uppercase",
  color: "rgba(226, 226, 226, 0.7)",
  whiteSpace: "normal",
};

interface StaticPreLoaderProps {
  onComplete: () => void;
}

/**
 * Lightweight preloader for touch, reduced-motion and non-WebGL devices.
 * It intentionally has no Three.js / React Three Fiber imports, so phones
 * never download the desktop-only shader loader bundle.
 */
export default function StaticPreLoader({ onComplete }: StaticPreLoaderProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [mounted, setMounted] = useState(true);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    getLenis()?.stop();

    let disposed = false;
    let scrollLocked = true;
    const unlockScroll = () => {
      if (!scrollLocked) return;
      scrollLocked = false;
      root.style.overflow = previousOverflow;
      getLenis()?.start();
    };

    const timers: number[] = [];
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const finish = () => {
      if (disposed) return;
      // mounted=false only hides this component; it does not unmount it.
      // Unlock native scrolling at the handoff instead of waiting for cleanup.
      unlockScroll();
      onCompleteRef.current();
      if (prefersReduced) {
        setMounted(false);
        return;
      }
      setLeaving(true);
      timers.push(window.setTimeout(() => setMounted(false), 460));
    };

    if (prefersReduced) {
      finish();
    } else {
      BOOT_LINES.forEach((line, index) => {
        timers.push(
          window.setTimeout(() => {
            if (!disposed) setLines((current) => [...current.slice(-7), line]);
          }, 90 + index * 205),
        );
      });
      timers.push(window.setTimeout(finish, 1050));
    }

    return () => {
      disposed = true;
      timers.forEach(window.clearTimeout);
      unlockScroll();
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
        overflow: "hidden",
        opacity: leaving ? 0 : 1,
        transition: "opacity 460ms ease-out",
        background:
          "radial-gradient(circle at 18% 82%, rgba(201,168,82,.12), transparent 42%), radial-gradient(circle at 72% 18%, rgba(143,168,196,.07), transparent 38%), #0D0B09",
      }}
    >
      <div style={TERMINAL_STYLE}>
        {lines.map((line, index) => (
          <span key={`${index}-${line}`} style={{ overflowWrap: "anywhere" }}>
            {line}
          </span>
        ))}
        <span style={{ animation: "aman-static-loader-caret 1s steps(2) infinite" }}>_</span>
      </div>
      <style>{`@keyframes aman-static-loader-caret { 50% { opacity: 0; } }`}</style>
    </div>
  );
}
