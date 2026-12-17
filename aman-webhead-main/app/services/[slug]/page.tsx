import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicContentPage from "@/components/PublicContentPage";
import styles from "@/components/public-content-pages.module.css";
import { getContentPageData } from "@/lib/content-page-data";
import { readSiteSettings } from "@/lib/site-settings-store";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
function wantsPreview(query: Record<string, string | string[] | undefined>) {
  const value = query.preview;
  const builderPreview = query["vs-preview"];
  return value === "1" || (Array.isArray(value) && value.includes("1")) || builderPreview === "1" || (Array.isArray(builderPreview) && builderPreview.includes("1"));
}
function serviceTitle(service: { title: string; metaTitle: string }, siteName: string) {
  return service.metaTitle.trim() || `${service.title} | ${siteName}`;
}
export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { content, preview } = await getContentPageData(wantsPreview(query));
  const service = content.services.find((item) => item.slug === slug && (preview || item.published));
  if (!service) return { title: "Service not found", robots: { index: false, follow: false } };
  const settings = await readSiteSettings();
  const canonical = new URL(`/services/${service.slug}`, settings.siteUrl).toString();
  const title = serviceTitle(service, settings.siteName);
  const description = service.metaDescription.trim() || service.summary;
  const image = settings.ogImage || settings.twitterImage;
  return {
    title,
    description,
    alternates: preview ? undefined : { canonical },
    robots: preview ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "website", title, description, url: canonical, siteName: settings.siteName, ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: settings.twitterCard, title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function ServiceDetailPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { content, preview } = await getContentPageData(wantsPreview(query));
  const service = content.services.find((item) => item.slug === slug && (preview || item.published));
  if (!service) notFound();
  const related = content.services.filter((item) => item.slug !== slug && (preview || item.published)).slice(0, 3);
  const serviceHref = (path: string) => preview ? `${path}?preview=1` : path;

  return <PublicContentPage activePage="services" preview={preview} profile={content.profile} resumePath={content.contact.resumePath}>
    <section className={styles.hero}>
      <p className={styles.eyebrow}><a href={serviceHref("/services")}>SERVICES</a> / {service.eyebrow}</p>
      <h1>{service.title.split(" ").slice(0, -1).join(" ")}<br/><em>{service.title.split(" ").slice(-1).join("")}</em></h1>
      <p className={styles.heroLead}>{service.intro}</p>
      <div className={styles.heroMeta}><span>{service.eyebrow}</span><span>{service.technologies.slice(0, 3).join(" / ")}</span><span>AmanWebHead</span></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>01 / OVERVIEW</div>
      <div className={styles.sectionBody}><h2>Built around the work.</h2><div className={styles.copy}><p>{service.overview}</p></div></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>02 / GOOD FIT FOR</div>
      <div className={styles.sectionBody}><h2>Where this helps.</h2><ul className={styles.highlights}>{service.audience.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>03 / DELIVERY SCOPE</div>
      <div className={styles.sectionBody}><h2>What can be included.</h2><div className={styles.cardGrid}>{service.deliverables.map((item, index) => <article className={styles.card} key={`${service.id}-deliverable-${index}`}><span className={styles.cardKicker}>DELIVERABLE {String(index + 1).padStart(2, "0")}</span><p>{item}</p></article>)}</div></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>04 / PROCESS</div>
      <div className={styles.sectionBody}><h2>From brief to delivery.</h2><div className={styles.timeline}>{service.processSteps.map((step, index) => <article className={styles.timelineItem} key={`${service.id}-step-${index}`}><span className={styles.timelinePeriod}>{String(index + 1).padStart(2, "0")} / STEP</span><div><h3>{step.title}</h3><p className={styles.timelineCompany}>{step.description}</p></div></article>)}</div></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>05 / TECHNOLOGY</div>
      <div className={styles.sectionBody}><h2>Tools across the stack.</h2><ul className={styles.pillList}>{service.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul></div>
    </section>

    <section className={styles.section}>
      <div className={styles.sectionIndex}>06 / OUTCOMES</div>
      <div className={styles.sectionBody}><h2>What the work should achieve.</h2><ul className={styles.highlights}>{service.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </section>

    {service.faqs.length ? <section className={styles.section}><div className={styles.sectionIndex}>07 / QUESTIONS</div><div className={styles.sectionBody}><h2>Frequently asked.</h2><div className="service-faq-list">{service.faqs.map((faq, index) => <details className="service-faq" key={`${service.id}-faq-${index}`}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div></div></section> : null}

    {related.length ? <section className={styles.section}><div className={styles.sectionIndex}>08 / RELATED SERVICES</div><div className={styles.sectionBody}><h2>Explore more capabilities.</h2><div className={styles.cardGrid}>{related.map((item) => <a className={styles.card} href={serviceHref(`/services/${item.slug}`)} key={item.id}><span className={styles.cardKicker}>{item.eyebrow}</span><h3>{item.title} ↗</h3><p>{item.summary}</p></a>)}</div></div></section> : null}

    <section className={styles.cta}><h2>Have a project in mind?</h2><a href={preview ? "/contact?preview=1" : "/contact"}>Discuss your project <span aria-hidden="true">↗</span></a></section>
  </PublicContentPage>;
}
