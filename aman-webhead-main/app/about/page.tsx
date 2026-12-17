import type { Metadata } from "next";
import PublicContentPage from "@/components/PublicContentPage";
import styles from "@/components/public-content-pages.module.css";
import { buildContentPageMetadata, getContentPageData } from "@/lib/content-page-data";
import MagneticLink from "@/components/motion/MagneticLink";
import AmbientWebGL from "@/components/motion/AmbientWebGL";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function wantsPreview(query: Record<string, string | string[] | undefined>) {
  const value = query.preview;
  const builderPreview = query["vs-preview"];
  return value === "1" || (Array.isArray(value) && value.includes("1")) || builderPreview === "1" || (Array.isArray(builderPreview) && builderPreview.includes("1"));
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const query = await searchParams;
  const preview = wantsPreview(query);
  const { content, preview: authorizedPreview } = await getContentPageData(preview);
  return buildContentPageMetadata({
    pathname: "/about",
    title: `About ${content.profile.fullName}`,
    description: content.profile.bioParagraphs[0] || `${content.profile.fullName} — ${content.profile.role}.`,
    preview: authorizedPreview,
  });
}

export default async function AboutPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const { content, preview } = await getContentPageData(wantsPreview(query));
  const education = content.education;

  return (
    <PublicContentPage
      activePage="about"
      preview={preview}
      profile={content.profile}
      resumePath={content.contact.resumePath}
    >
      <section className={styles.hero}>
        <p className={styles.eyebrow}>ABOUT / AMANWEBHEAD</p>
        <h1 className="aman-variable-heading">Built for the web.<br /><em>Grounded in delivery.</em></h1>
        <p className={styles.heroLead}>
          {content.profile.fullName} — {content.profile.role}. {content.profile.experienceLabel} across website development, e-commerce and digital delivery.
        </p>
        <div className={styles.heroMeta}>
          <span>{content.profile.location}</span>
          <span>{content.profile.experienceLabel}</span>
          <span>Independent & client delivery</span>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>01 / THE PROFILE</div>
        <div className={styles.sectionBody}>
          <h2 className="aman-variable-heading">A practical approach to building digital experiences.</h2>
          <div className={styles.copy}>
            {content.profile.bioParagraphs.map((paragraph, index) => <p key={`bio-${index}`}>{paragraph}</p>)}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>02 / EDUCATION</div>
        <div className={styles.sectionBody}>
          <h2 className="aman-variable-heading">Learning behind the work.</h2>
          <div className={styles.cardGrid}>
            {education.map((entry) => (
              <article className={styles.card} key={entry.id}>
                <span className={styles.cardKicker}>{entry.period || "EDUCATION"}</span>
                <h3>{entry.qualification}</h3>
                <p>{entry.institution}</p>
                {entry.affiliation ? <p>{entry.affiliation}</p> : null}
                {entry.result ? <ul className={styles.pillList}><li>{entry.result}</li></ul> : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>03 / TOOLKIT</div>
        <div className={styles.sectionBody}>
          <h2 className="aman-variable-heading">Tools and technologies in the workflow.</h2>
          <ul className={styles.pillList}>
            {content.skills.map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
        </div>
      </section>

      <section className={`${styles.cta} aman-webgl-cta`}>
        <AmbientWebGL />
        <h2 className="aman-variable-heading">Want to see the work<br />behind the experience?</h2>
        <MagneticLink href={preview ? "/?preview=1#projects" : "/#projects"} className="aman-cta-magnetic">Explore selected work <span aria-hidden="true">↗</span></MagneticLink>
      </section>
    </PublicContentPage>
  );
}
