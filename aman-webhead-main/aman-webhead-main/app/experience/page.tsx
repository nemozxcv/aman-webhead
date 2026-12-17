import type { Metadata } from "next";
import PublicContentPage from "@/components/PublicContentPage";
import styles from "@/components/public-content-pages.module.css";
import { buildContentPageMetadata, getContentPageData } from "@/lib/content-page-data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function wantsPreview(query: Record<string, string | string[] | undefined>) {
  const value = query.preview;
  return value === "1" || (Array.isArray(value) && value.includes("1"));
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const query = await searchParams;
  const { content, preview } = await getContentPageData(wantsPreview(query));
  return buildContentPageMetadata({
    pathname: "/experience",
    title: `${content.profile.fullName} — Experience`,
    description: `Professional experience of ${content.profile.fullName}: ${content.experience.map((item) => `${item.role} at ${item.company}`).join("; ")}.`,
    preview,
  });
}

export default async function ExperiencePage({ searchParams }: PageProps) {
  const query = await searchParams;
  const { content, preview } = await getContentPageData(wantsPreview(query));

  return (
    <PublicContentPage
      activePage="experience"
      preview={preview}
      profile={content.profile}
      resumePath={content.contact.resumePath}
    >
      <section className={styles.hero}>
        <p className={styles.eyebrow}>EXPERIENCE / DELIVERY</p>
        <h1>Work shaped by<br /><em>real-world builds.</em></h1>
        <p className={styles.heroLead}>
          A record of professional roles, responsibilities and delivery highlights from {content.profile.fullName}.
        </p>
        <div className={styles.heroMeta}>
          <span>{content.profile.experienceLabel}</span>
          <span>{content.experience.length} professional roles</span>
          <span>{content.profile.location}</span>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>01 / PROFESSIONAL EXPERIENCE</div>
        <div className={styles.sectionBody}>
          <h2>Roles and responsibilities.</h2>
          <div className={styles.timeline}>
            {content.experience.map((entry, index) => (
              <article className={styles.timelineItem} key={entry.id}>
                <div className={styles.timelinePeriod}>{entry.period}</div>
                <div>
                  <h3>{entry.role}</h3>
                  <p className={styles.timelineCompany}>{entry.company}</p>
                  {entry.highlights.length ? (
                    <ul className={styles.highlights}>
                      {entry.highlights.map((highlight, highlightIndex) => <li key={`${entry.id}-highlight-${highlightIndex}`}>{highlight}</li>)}
                    </ul>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>02 / EDUCATION</div>
        <div className={styles.sectionBody}>
          <h2>Education and qualifications.</h2>
          <div className={styles.cardGrid}>
            {content.education.map((entry) => (
              <article className={styles.card} key={entry.id}>
                <span className={styles.cardKicker}>{entry.period || "QUALIFICATION"}</span>
                <h3>{entry.qualification}</h3>
                <p>{entry.institution}</p>
                {entry.affiliation ? <p>{entry.affiliation}</p> : null}
                {entry.result ? <ul className={styles.pillList}><li>{entry.result}</li></ul> : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.cta}>
        <h2>Interested in working<br />together?</h2>
        <a href={preview ? "/?preview=1#contact" : "/#contact"}>Start a conversation <span aria-hidden="true">↗</span></a>
      </section>
    </PublicContentPage>
  );
}
