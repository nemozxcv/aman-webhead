"use client";

import React, { useEffect, useRef, useState, startTransition } from "react";
import type { SiteContent } from "@/lib/site-content-types";

const COMMAND = "whoami --profile aman";

const G = ({ children }: { children: React.ReactNode }) => (
  <span className="term-punct">{children}</span>
);

function JsonOutput({ content }: { content: SiteContent }) {
  const focus = content.skills.slice(0, 3);
  const experience = content.experience.slice(0, 3);
  return (
    <pre className="term-output">
      <G>{"{"}</G>{"\n"}
      {'  '}<span className="term-key">&quot;role&quot;</span><G>{": "}</G><span className="term-str">&quot;{content.profile.role}&quot;</span><G>{","}</G>{"\n"}
      {'  '}<span className="term-key">&quot;experience&quot;</span><G>{": "}</G><span className="term-str">&quot;{content.profile.experienceLabel}&quot;</span><G>{","}</G>{"\n"}
      {'  '}<span className="term-key">&quot;location&quot;</span><G>{": "}</G><span className="term-str">&quot;{content.profile.location}&quot;</span><G>{","}</G>{"\n"}
      {'  '}<span className="term-key">&quot;focus&quot;</span><G>{": ["}</G>{"\n"}
      {focus.map((skill, index) => (
        <React.Fragment key={`${skill}-${index}`}>
          {'    '}<span className="term-str">&quot;{skill}&quot;</span>{index < focus.length - 1 ? <G>{","}</G> : null}{"\n"}
        </React.Fragment>
      ))}
      {'  '}<G>{"],"}</G>{"\n"}
      {'  '}<span className="term-key">&quot;experience_history&quot;</span><G>{": ["}</G>{"\n"}
      {experience.map((entry, index) => (
        <React.Fragment key={entry.id}>
          {'    '}<span className="term-str">&quot;{entry.role} · {entry.company} · {entry.period}&quot;</span>{index < experience.length - 1 ? <G>{","}</G> : null}{"\n"}
          {entry.highlights.slice(0, 2).map((highlight, highlightIndex) => (
            <React.Fragment key={`${entry.id}-${highlightIndex}`}>
              {'      '}<span className="term-key">&quot;highlight_{highlightIndex + 1}&quot;</span><G>{": "}</G><span className="term-str">&quot;{highlight}&quot;</span>{"\n"}
            </React.Fragment>
          ))}
        </React.Fragment>
      ))}
      {'  '}<G>{"],"}</G>{"\n"}
      {'  '}<span className="term-key">&quot;education&quot;</span><G>{": ["}</G>{"\n"}
      {content.education.map((entry, index) => (
        <React.Fragment key={entry.id}>
          {'    '}<span className="term-str">&quot;{entry.qualification} · {entry.institution}{entry.result ? ` · ${entry.result}` : ""}&quot;</span>{index < content.education.length - 1 ? <G>{","}</G> : null}{"\n"}
        </React.Fragment>
      ))}
      {'  '}<G>{"]"}</G>{"\n"}
      <G>{"}"}</G>
    </pre>
  );
}

export default function TerminalBlock({ content }: { content: SiteContent }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [command, setCommand] = useState("");
  const [showOutput, setShowOutput] = useState(false);
  const [started, setStarted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    startTransition(() => setReducedMotion(mq.matches));
    const handler = (e: MediaQueryListEvent) => startTransition(() => setReducedMotion(e.matches));
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    if (reducedMotion) {
      startTransition(() => {
        setCommand(COMMAND);
        setShowOutput(true);
      });
      return;
    }
    let charIndex = 0;
    const interval = setInterval(() => {
      charIndex += 1;
      setCommand(COMMAND.slice(0, charIndex));
      if (charIndex === COMMAND.length) {
        clearInterval(interval);
        setTimeout(() => setShowOutput(true), 500);
      }
    }, 95);
    return () => clearInterval(interval);
  }, [started, reducedMotion]);

  return (
    <div ref={containerRef} className="term-shell">
      <div className="term-shell-inner">
        <div className="term-bar">
          <div className="term-dots">
            <span className="term-dot term-dot--red" />
            <span className="term-dot term-dot--yellow" />
            <span className="term-dot term-dot--green" />
          </div>
          <span className="term-title">guest@amanwebhead: ~</span>
        </div>
        <div className={`term-body${showOutput ? " is-expanded" : ""}`}>
          <div className="term-line">
            <span className="term-prompt-arrow">➡︎</span>
            <span className="term-prompt-dir">~</span>
            <span className="term-typed">{command}</span>
            {!showOutput && <span className="terminal-cursor" aria-hidden="true" />}
          </div>
          {showOutput && (
            <div className="fade-in-fast">
              <JsonOutput content={content} />
              <div className="term-line term-line--mt">
                <span className="term-prompt-arrow">➡︎</span>
                <span className="term-prompt-dir">~</span>
                <span className="terminal-cursor" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
