import type { Metadata } from "next";
import PublicContentPage from "@/components/PublicContentPage";
import ContactInquiryForm from "@/components/ContactInquiryForm";
import styles from "@/components/public-content-pages.module.css";
import { getContentPageData } from "@/lib/content-page-data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Contact Aman Kumar | Start a Website Project",
  description: "Discuss a WordPress, Shopify, WooCommerce, headless commerce or custom website project with Aman Kumar at AmanWebHead.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Aman Kumar | AmanWebHead",
    description: "Have a website or eCommerce project in mind? Share your brief with Aman Kumar.",
    url: "/contact",
    type: "website",
  },
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function wantsPreview(query: Record<string, string | string[] | undefined>) {
  const value = query.preview;
  const builderPreview = query["vs-preview"];
  return value === "1" || (Array.isArray(value) && value.includes("1")) || builderPreview === "1" || (Array.isArray(builderPreview) && builderPreview.includes("1"));
}

export default async function ContactPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const { content, preview } = await getContentPageData(wantsPreview(query));
  const contact = content.contact;

  return (
    <PublicContentPage activePage="contact" preview={preview} profile={content.profile} resumePath={contact.resumePath}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>CONTACT / AMANWEBHEAD</p>
        <h1>Good work starts<br /><em>with a conversation.</em></h1>
        <p className={styles.heroLead}>Have a website, eCommerce or digital experience in mind? Share what you’re working on. We can start with the problem, the idea or simply a question.</p>
        <div className={styles.heroMeta}>
          <span>{content.profile.location}</span>
          <span>Project enquiries</span>
          <span>Freelance & professional opportunities</span>
        </div>
      </section>

      <section className="contact-page-layout" aria-label="Contact information and project inquiry">
        <aside className="contact-page-aside">
          <span className="inquiry-kicker">LET’S CONNECT</span>
          <h2>Choose the way<br />that works for you.</h2>
          <p>For project discussions, collaborations or professional opportunities, use the inquiry form or reach out directly.</p>
          <div className="contact-page-links">
            {contact.email ? <a href={`mailto:${contact.email}`}><span>Email</span><strong>{contact.email}</strong><i aria-hidden="true">↗</i></a> : null}
            {contact.phone ? <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}><span>Phone / WhatsApp</span><strong>{contact.phone}</strong><i aria-hidden="true">↗</i></a> : null}
            {contact.linkedin ? <a href={contact.linkedin} target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><strong>Connect professionally</strong><i aria-hidden="true">↗</i></a> : null}
            {contact.github ? <a href={contact.github} target="_blank" rel="noopener noreferrer"><span>GitHub</span><strong>Explore code & experiments</strong><i aria-hidden="true">↗</i></a> : null}
            {contact.resumePath ? <a href={contact.resumePath} target="_blank" rel="noopener noreferrer"><span>Resume</span><strong>View professional profile</strong><i aria-hidden="true">↗</i></a> : null}
          </div>
          <div className="contact-page-note"><span className="contact-page-note-dot" /> Based in {content.profile.location}</div>
        </aside>
        <ContactInquiryForm />
      </section>

      <section className={styles.cta}>
        <h2>Not ready with a full brief?<br />That’s completely fine.</h2>
        <a href={contact.email ? `mailto:${contact.email}` : "/about"}>Start with a simple email <span aria-hidden="true">↗</span></a>
      </section>
    </PublicContentPage>
  );
}
