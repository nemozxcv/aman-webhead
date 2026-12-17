"use client";

import { useEffect, useState } from "react";
import BrandLogo from "./BrandLogo";
import styles from "./public-site-header.module.css";

export type PublicRouteKey = "home" | "about" | "experience" | "services" | "contact" | "work";

type Props = {
  activePage?: PublicRouteKey;
  resumePath?: string;
  preview?: boolean;
  projectBackLink?: boolean;
};

const LINKS: { href: string; label: string; key: PublicRouteKey }[] = [
  { href: "/#projects", label: "Work", key: "work" },
  { href: "/about", label: "About", key: "about" },
  { href: "/experience", label: "Experience", key: "experience" },
  { href: "/services", label: "Services", key: "services" },
  { href: "/contact", label: "Contact", key: "contact" },
];

function hrefFor(href: string, preview: boolean) {
  if (!preview) return href;
  return href.startsWith("/#") ? `/?preview=1${href.slice(1)}` : `${href}?preview=1`;
}

export default function PublicSiteHeader({ activePage, resumePath, preview = false, projectBackLink = false }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={styles.header}>
      <a href={preview ? "/?preview=1" : "/"} className={styles.wordmark} aria-label="AmanWebHead home" onClick={close}>
        <BrandLogo alt="" priority />
      </a>
      <button
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls="aman-public-navigation"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? "CLOSE" : "MENU"}</span>
        <i className={open ? styles.menuIconOpen : styles.menuIcon} aria-hidden="true"><b /><b /></i>
      </button>
      <nav id="aman-public-navigation" className={`${styles.navigation} ${open ? styles.navigationOpen : ""}`} aria-label="Main navigation">
        {LINKS.map((item) => (
          <a
            key={item.key}
            href={hrefFor(item.href, preview)}
            className={activePage === item.key ? styles.activeLink : undefined}
            aria-current={activePage === item.key ? "page" : undefined}
            onClick={close}
          >
            {item.label}
          </a>
        ))}
        {resumePath ? <a className={styles.mobileResume} href={resumePath} target="_blank" rel="noopener noreferrer" onClick={close}>Resume <span aria-hidden="true">↗</span></a> : null}
      </nav>
      {resumePath ? <a className={styles.resumeLink} href={resumePath} target="_blank" rel="noopener noreferrer">Resume <span aria-hidden="true">↗</span></a> : null}
      {projectBackLink ? <a className={styles.backLink} href={hrefFor("/#projects", preview)}><span aria-hidden="true">←</span> Back to selected work</a> : null}
    </header>
  );
}
