import type { Metadata } from "next";
import Image from "next/image";
import PublicSiteHeader from "@/components/PublicSiteHeader";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import styles from "./case-study.module.css";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readProjects } from "@/lib/project-store";
import { readDraftProjects } from "@/lib/draft-content-store";
import { readSiteSettings } from "@/lib/site-settings-store";
import type { ProjectContent, ProjectMedia } from "@/lib/project-types";
import LiquidImageTransition from "@/components/motion/LiquidImageTransition";
import MagneticLink from "@/components/motion/MagneticLink";
import VisualStudioPublicRenderer, { VisualStudioGlobalSlot } from "@/components/VisualStudioPublicRenderer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function getProject(slug: string, previewRequested: boolean) {
  const cookieStore = await cookies();
  const previewAuthorized = previewRequested && verifyAdminSessionToken(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
  );
  const projects = previewAuthorized ? await readDraftProjects() : await readProjects();
  const visibleProjects = previewAuthorized
    ? projects
    : projects.filter((project) => project.published);
  const project = visibleProjects.find((item) => item.id === slug) ?? null;
  return { project, projects: visibleProjects, preview: Boolean(previewAuthorized) };
}

function getProjectMedia(project: ProjectContent): ProjectMedia[] {
  if (project.media?.length) return project.media;
  return project.images.map((src, index) => ({
    id: `legacy-${project.id}-${index}`,
    type: "image" as const,
    src,
    alt: project.imageAlts[index] ?? project.title,
  }));
}

function projectDescription(project: ProjectContent) {
  const base = project.description?.trim() || `${project.title} — ${project.subtitle}`;
  return base.length > 300 ? `${base.slice(0, 297).trimEnd()}…` : base;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { project, preview } = await getProject(slug, query.preview === "1" || (Array.isArray(query.preview) && query.preview.includes("1")));
  if (!project) return { title: "Project not found" };

  const settings = await readSiteSettings();
  const canonical = new URL(`/work/${project.id}`, settings.siteUrl).toString();
  const image = getProjectMedia(project).find((item) => item.type === "image")?.src;
  const description = projectDescription(project);

  return {
    title: `${project.title} — Case Study`,
    description,
    alternates: preview ? undefined : { canonical },
    robots: preview ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      title: `${project.title} — AmanWebHead`,
      description,
      url: canonical,
      siteName: settings.siteName,
      ...(image ? { images: [{ url: image, alt: `${project.title} project preview` }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — AmanWebHead`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

function MediaItem({ item, title, priority = false }: {
  item: ProjectMedia;
  title: string;
  priority?: boolean;
}) {
  if (item.type === "video") {
    return (
      <video
        className={styles.mediaVideo}
        controls
        playsInline
        preload="metadata"
        poster={item.poster}
        aria-label={item.alt || `${title} project demonstration`}
      >
        <source src={item.src} type={item.src.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4"} />
        Your browser does not support embedded video.
      </video>
    );
  }

  return (
    <Image
      src={item.src}
      alt={item.alt || title}
      fill
      priority={priority}
      sizes="(max-width: 760px) 100vw, (max-width: 1200px) 50vw, 900px"
      className={styles.mediaImage}
    />
  );
}

export default async function ProjectCaseStudyPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { project, projects, preview } = await getProject(slug, query.preview === "1" || (Array.isArray(query.preview) && query.preview.includes("1")));
  if (!project) notFound();

  const media = getProjectMedia(project);
  const firstMedia = media[0];
  const remainingMedia = media.slice(1);
  const projectIndex = projects.findIndex((item) => item.id === project.id);
  const previousProject = projectIndex > 0 ? projects[projectIndex - 1] : null;
  const nextProject = projectIndex >= 0 && projectIndex < projects.length - 1
    ? projects[projectIndex + 1]
    : null;
  const liveLink = project.links.find((link) => link.demo) ?? project.links[0];
  const previewQuery = preview ? "?preview=1" : "";

  return (
    <main className={styles.page} data-layout={project.layoutPreset ?? "standard"}>
      {preview ? <div className={styles.previewBanner}>PRIVATE DRAFT PREVIEW · VISIBLE ONLY TO YOUR ADMIN SESSION</div> : null}

      <VisualStudioGlobalSlot slot="global-header" previewRequested={preview} />
      <PublicSiteHeader activePage="work" preview={preview} projectBackLink />

      <article className={styles.article}>
        <section className={styles.hero}>
          <div className={styles.eyebrow}>
            <span>CASE STUDY</span>
            <span className={styles.eyebrowRule} />
            <span>{String(projectIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
          </div>
          <h1>{project.title}</h1>
          <p className={styles.subtitle}>{project.subtitle}</p>
          <p className={styles.intro}>{project.description}</p>

          <div className={styles.heroActions}>
            {liveLink ? (
              <MagneticLink href={liveLink.href} target="_blank" rel="noopener noreferrer" className={styles.primaryAction}>
                {liveLink.label || "View project"} <span aria-hidden="true">↗</span>
              </MagneticLink>
            ) : null}
            <MagneticLink href={preview ? `/?preview=1#projects` : "/#projects"} className={styles.secondaryAction}>Explore more work</MagneticLink>
          </div>
        </section>

        {(project.clientName || project.myRole || project.projectYear || project.duration || project.industry) ? (
          <dl className={styles.metaGrid}>
            {project.clientName ? <div><dt>CLIENT</dt><dd>{project.clientName}</dd></div> : null}
            {project.myRole ? <div><dt>MY ROLE</dt><dd>{project.myRole}</dd></div> : null}
            {project.projectYear ? <div><dt>YEAR</dt><dd>{project.projectYear}</dd></div> : null}
            {project.duration ? <div><dt>DURATION</dt><dd>{project.duration}</dd></div> : null}
            {project.industry ? <div><dt>INDUSTRY</dt><dd>{project.industry}</dd></div> : null}
          </dl>
        ) : null}

        {firstMedia ? (
          <section className={styles.leadMedia} aria-label={`${project.title} featured media`}>
            <div className={`${styles.mediaFrame} ${firstMedia.type === "video" ? styles.videoFrame : ""}`}>
              <MediaItem item={firstMedia} title={project.title} priority />
            </div>
            {firstMedia.alt ? <p className={styles.mediaCaption}>{firstMedia.alt}</p> : null}
          </section>
        ) : (
          <section className={styles.emptyMedia}>
            <span>PROJECT VISUALS</span>
            <strong>{project.title}</strong>
            <p>Add project screenshots or videos from Admin → Projects → Project media gallery.</p>
          </section>
        )}

        <section className={styles.overviewSection}>
          <div className={styles.sectionLabel}>01 / OVERVIEW</div>
          <div className={styles.overviewContent}>
            <h2>Designed around the real brief.</h2>
            <p>{project.description}</p>
            {project.scope ? <div className={styles.scopeNote}><span>SCOPE OF WORK</span><p>{project.scope}</p></div> : null}
          </div>
        </section>

        {(project.challenge || project.approach || project.outcome) ? (
          <section className={styles.storyGrid}>
            {project.challenge ? <div><span>02 / THE CHALLENGE</span><h2>What needed to be solved.</h2><p>{project.challenge}</p></div> : null}
            {project.approach ? <div><span>03 / THE APPROACH</span><h2>How I approached it.</h2><p>{project.approach}</p></div> : null}
            {project.outcome ? <div className={styles.outcome}><span>04 / THE OUTCOME</span><h2>What changed.</h2><p>{project.outcome}</p></div> : null}
          </section>
        ) : null}

        {remainingMedia.length ? (
          <section className={styles.gallerySection}>
            <div className={styles.galleryHeading}>
              <div className={styles.sectionLabel}>PROJECT GALLERY</div>
              <p>{remainingMedia.length} additional {remainingMedia.length === 1 ? "view" : "views"}</p>
            </div>
            <div className={styles.galleryGrid}>
              {remainingMedia.map((item, index) => (
                <figure className={styles.galleryItem} key={item.id}>
                  {item.type === "image" ? (
                    <LiquidImageTransition>
                      <div className={styles.mediaFrame}>
                        <MediaItem item={item} title={project.title} />
                      </div>
                    </LiquidImageTransition>
                  ) : (
                    <div className={`${styles.mediaFrame} ${styles.videoFrame}`}>
                      <MediaItem item={item} title={project.title} />
                    </div>
                  )}
                  {item.alt ? <figcaption>{item.alt}</figcaption> : null}
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        {(project.proofPoints.length || project.tags.length || project.tech) ? (
          <section className={styles.detailsGrid}>
            <div>
              <div className={styles.sectionLabel}>DELIVERY NOTES</div>
              <h2>What went into the build.</h2>
              {project.proofPoints.length ? (
                <ul className={styles.proofList}>
                  {project.proofPoints.map((point) => <li key={point}>{point}</li>)}
                </ul>
              ) : null}
            </div>
            <div className={styles.stackPanel}>
              <span>TECHNOLOGY & TOOLS</span>
              <p>{project.tech}</p>
              <div className={styles.tags}>
                {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
              </div>
            </div>
          </section>
        ) : null}

        <section className={styles.projectFooter}>
          <span>HAVE A SIMILAR PROJECT IN MIND?</span>
          <h2>Let's build something<br/><em>worth experiencing.</em></h2>
          <a href={preview ? "/contact?preview=1" : "/contact"} className={styles.primaryAction}>Start a conversation <span aria-hidden="true">↗</span></a>
        </section>

        <nav className={styles.projectNavigation} aria-label="Other projects">
          {previousProject ? (
            <a href={`/work/${previousProject.id}${previewQuery}`}>
              <span>PREVIOUS PROJECT</span><strong>← {previousProject.title}</strong>
            </a>
          ) : <span />}
          {nextProject ? (
            <a href={`/work/${nextProject.id}${previewQuery}`}>
              <span>NEXT PROJECT</span><strong>{nextProject.title} →</strong>
            </a>
          ) : <span />}
        </nav>
      </article>
      <VisualStudioPublicRenderer slug="work" previewRequested={preview} />

      <footer className={styles.footer}>
        <a href={preview ? "/?preview=1" : "/"}>AmanWebHead</a>
        <nav aria-label="Footer navigation">
          <a href="/#projects">Work</a><a href="/about">About</a><a href="/experience">Experience</a><a href="/services">Services</a><a href="/contact">Contact</a>
        </nav>
        <span>© {new Date().getFullYear()} Aman Kumar</span>
        <a href={preview ? "/contact?preview=1" : "/contact"}>Discuss a project ↗</a>
      </footer>
      <VisualStudioGlobalSlot slot="global-footer" previewRequested={preview} />
    </main>
  );
}
