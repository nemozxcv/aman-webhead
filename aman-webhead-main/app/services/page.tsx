import type { Metadata } from "next";
import PublicContentPage from "@/components/PublicContentPage";
import styles from "@/components/public-content-pages.module.css";
import { buildContentPageMetadata, getContentPageData } from "@/lib/content-page-data";
import SpotlightCard from "@/components/ui/SpotlightCard";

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
  const { content, preview } = await getContentPageData(wantsPreview(query));
  return buildContentPageMetadata({
    pathname: "/services",
    title: `${content.profile.fullName} — Services & Capabilities`,
    description: `Website and e-commerce development services: ${content.services.filter((item) => preview || item.published).map((item) => item.title).join(", ")}.`,
    preview,
  });
}

export default async function ServicesPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const { content, preview } = await getContentPageData(wantsPreview(query));

  return (
    <PublicContentPage
      activePage="services"
      preview={preview}
      profile={content.profile}
      resumePath={content.contact.resumePath}
    >
      <section className={styles.hero}>
        <p className={styles.eyebrow}>SERVICES / CAPABILITIES</p>
        <h1>From platform<br /><em>to experience.</em></h1>
        <p className={styles.heroLead}>
          Development capabilities and delivery approaches drawn from {content.profile.fullName}'s professional practice.
        </p>
        <div className={styles.heroMeta}>
          <span>Website development</span>
          <span>E-commerce</span>
          <span>Custom integrations</span>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>01 / CORE CAPABILITIES</div>
        <div className={styles.sectionBody}>
          <h2>What I build.</h2>
          <div className={styles.cardGrid}>
            {content.disciplines.map((discipline, index) => (
              <SpotlightCard className={styles.card} key={discipline.id}>
                <article>
                  <span className={styles.cardKicker}>{discipline.status || `CAPABILITY ${String(index + 1).padStart(2, "0")}`}</span>
                  <h3>{discipline.title}</h3>
                  <p>{discipline.description}</p>
                  {discipline.tags.length ? (
                    <ul className={styles.pillList}>{discipline.tags.map((tag) => <li key={`${discipline.id}-${tag}`}>{tag}</li>)}</ul>
                  ) : null}
                  {discipline.steps.length ? (
                    <ol className={styles.steps}>{discipline.steps.map((step) => <li key={`${discipline.id}-${step}`}>{step}</li>)}</ol>
                  ) : null}
                </article>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>02 / DETAILED SERVICES</div>
        <div className={styles.sectionBody}>
          <h2>Explore a service.</h2>
          <div className={styles.cardGrid}>
            {content.services.filter((service) => preview || service.published).map((service) => (
              <SpotlightCard className={styles.card} key={service.id}>
                <a href={`${preview ? `/services/${service.slug}?preview=1` : `/services/${service.slug}`}`}>
                  <span className={styles.cardKicker}>{service.eyebrow}</span>
                  <h3>{service.title} ↗</h3>
                  <p>{service.summary}</p>
                  <ul className={styles.pillList}>{service.technologies.slice(0, 4).map((technology) => <li key={`${service.id}-${technology}`}>{technology}</li>)}</ul>
                </a>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIndex}>03 / TECHNOLOGY TOOLKIT</div>
        <div className={styles.sectionBody}>
          <h2>Technologies used across delivery.</h2>
          <ul className={styles.pillList}>
            {content.skills.map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
        </div>
      </section>

      <section className={styles.cta}>
        <h2>Have a build in mind?</h2>
        <a href={preview ? "/contact?preview=1" : "/contact"}>Discuss your project <span aria-hidden="true">↗</span></a>
      </section>
    </PublicContentPage>
  );
}
