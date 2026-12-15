import type { ReactNode } from "react";
import styles from "./public-content-pages.module.css";
import type { SiteProfile } from "../lib/site-content-types";

export type PublicContentPageKey = "about" | "experience" | "services";

const NAVIGATION: { href: string; label: string; key?: PublicContentPageKey }[] = [
  { href: "/#projects", label: "Work" },
  { href: "/about", label: "About", key: "about" },
  { href: "/experience", label: "Experience", key: "experience" },
  { href: "/services", label: "Services", key: "services" },
  { href: "/#contact", label: "Contact" },
];

function navigationHref(href: string, preview: boolean) {
  if (!preview) return href;
  if (href.startsWith("/#")) return `/?preview=1${href.slice(1)}`;
  return `${href}?preview=1`;
}

export default function PublicContentPage({
  activePage,
  preview,
  profile,
  resumePath,
  children,
}: {
  activePage: PublicContentPageKey;
  preview: boolean;
  profile: SiteProfile;
  resumePath: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      {preview ? (
        <div className={styles.previewBanner} role="status">
          <span>ADMIN PREVIEW · UNPUBLISHED SITE CONTENT</span>
          <a href="/">Exit preview ↗</a>
        </div>
      ) : null}

      <header className={styles.header}>
        <a href="/" className={styles.wordmark} aria-label="AmanWebHead home">
          <img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} />
        </a>
        <nav className={styles.navigation} aria-label="Main navigation">
          {NAVIGATION.map((item) => (
            <a
              key={item.href}
              href={navigationHref(item.href, preview)}
              className={item.key === activePage ? styles.activeLink : undefined}
              aria-current={item.key === activePage ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <a className={styles.resumeLink} href={resumePath} target="_blank" rel="noopener noreferrer">
          Resume <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div>
          <span className={styles.footerMark}><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></span>
          <p>{profile.fullName} · AmanWebHead</p>
        </div>
        <nav aria-label="Footer navigation">
          {NAVIGATION.map((item) => (
            <a key={item.href} href={navigationHref(item.href, preview)}>
              {item.label}
            </a>
          ))}
        </nav>
        <span className={styles.footerLocation}>{profile.location}</span>
      </footer>
    </div>
  );
}
