import type { ReactNode } from "react";
import styles from "./public-content-pages.module.css";
import PublicSiteHeader from "./PublicSiteHeader";
import type { SiteProfile } from "../lib/site-content-types";
import VisualStudioPublicRenderer, { VisualStudioGlobalSlot } from "./VisualStudioPublicRenderer";

export type PublicContentPageKey = "about" | "experience" | "services" | "contact";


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
    <div className={styles.page} id="top">
      {preview ? (
        <div className={styles.previewBanner} role="status">
          <span>ADMIN PREVIEW · UNPUBLISHED SITE CONTENT</span>
          <a href="/">Exit preview ↗</a>
        </div>
      ) : null}

      <VisualStudioGlobalSlot slot="global-header" previewRequested={preview} />
      <PublicSiteHeader activePage={activePage} preview={preview} resumePath={resumePath} />

      <main className={styles.main}>{children}<VisualStudioPublicRenderer slug={activePage} previewRequested={preview} /></main>

      <footer className={styles.footer}>
        <p>© {new Date().getFullYear()} {profile.fullName} · AmanWebHead</p>
        <nav aria-label="Footer navigation">
          <a href="/#projects">Work</a><a href="/about">About</a><a href="/experience">Experience</a><a href="/services">Services</a><a href="/contact">Contact</a>
        </nav>
        <span className={styles.footerLocation}>{profile.location}</span>
        <a href="#top">Back to top ↑</a>
      </footer>
      <VisualStudioGlobalSlot slot="global-footer" previewRequested={preview} />
    </div>
  );
}
