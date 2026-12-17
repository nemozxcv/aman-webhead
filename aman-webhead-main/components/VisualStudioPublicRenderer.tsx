import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readPublishedVisualStudioPage } from "@/lib/visual-studio-publishing";
import { readVisualStudio } from "@/lib/visual-studio-store";
import { readProjects } from "@/lib/project-store";
import { readDraftProjects, readDraftSiteContent } from "@/lib/draft-content-store";
import { readSiteContent } from "@/lib/site-content-store";
import ContactInquiryForm from "@/components/ContactInquiryForm";
import type { VisualNode, VisualStyle } from "@/lib/visual-studio-types";
import type { CSSProperties, ReactNode } from "react";

function safeHref(value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("..")) return value;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:" ? value : undefined; } catch { return undefined; }
}
function safeImage(value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/assets/") || value.startsWith("/uploads/")) return value.includes("..") ? undefined : value;
  return undefined;
}
function css(style: VisualStyle | undefined): CSSProperties {
  if (!style) return {};
  const result: CSSProperties = {};
  const allowed = ["width","maxWidth","minHeight","gap","padding","margin","color","background","fontSize","fontWeight","lineHeight","textAlign","borderRadius","border","opacity"] as const;
  for (const key of allowed) { const value = style[key]; if (typeof value === "string") (result as Record<string, unknown>)[key] = value; }
  if (style.display) result.display = style.display;
  if (style.direction) result.flexDirection = style.direction;
  if (style.align) result.alignItems = ({start:"flex-start",center:"center",end:"flex-end",stretch:"stretch"} as const)[style.align];
  if (style.justify) result.justifyContent = ({start:"flex-start",center:"center",end:"flex-end",between:"space-between"} as const)[style.justify];
  return result;
}
function interpolate(text: string, profile: {fullName:string;role:string;location:string;experienceLabel:string}, contact: {email:string;phone:string}) {
  return text.replace(/\{\{\s*(profile\.(?:fullName|role|location|experienceLabel)|contact\.(?:email|phone))\s*\}\}/g, (_, key: string) => {
    const values: Record<string,string> = {"profile.fullName":profile.fullName,"profile.role":profile.role,"profile.location":profile.location,"profile.experienceLabel":profile.experienceLabel,"contact.email":contact.email,"contact.phone":contact.phone};
    return values[key] ?? "";
  });
}

async function getData(preview: boolean) {
  const [projects, content] = await Promise.all([preview ? readDraftProjects() : readProjects(), preview ? readDraftSiteContent() : readSiteContent()]);
  return { projects: projects.filter(project => preview || project.published), content };
}

async function RenderNode({ node, preview, profile, contact, projects, services }: {
  node: VisualNode; preview: boolean;
  profile: {fullName:string;role:string;location:string;experienceLabel:string};
  contact: {email:string;phone:string};
  projects: Awaited<ReturnType<typeof getData>>["projects"];
  services: Awaited<ReturnType<typeof getData>>["content"]["services"];
}): Promise<ReactNode> {
  const style = css(node.styles.desktop);
  const text = interpolate(node.content, profile, contact);
  const children = await Promise.all(node.children.map(child => RenderNode({node:child,preview,profile,contact,projects,services})));
  const childList = <>{children}</>;
  switch (node.type) {
    case "container": return <section key={node.id} style={style} className="vs-public-container">{childList}</section>;
    case "heading": return <h2 key={node.id} style={style}>{text}</h2>;
    case "text": return <p key={node.id} style={style}>{text}</p>;
    case "image": { const src = safeImage(node.src); return src ? <figure key={node.id} style={style}><Image src={src} alt={node.label || ""} width={1600} height={1000} sizes="(max-width: 760px) 100vw, 80vw" style={{width:"100%",height:"auto",objectFit:"cover",borderRadius:node.styles.desktop?.borderRadius}} /></figure> : null; }
    case "button": { const href = safeHref(node.href); return href ? <Link key={node.id} href={href} style={style} className="vs-public-button">{text || "Learn more"}</Link> : null; }
    case "divider": return <hr key={node.id} style={style}/>;
    case "spacer": return <div key={node.id} aria-hidden="true" style={{...style,minHeight:node.styles.desktop?.minHeight || "32px"}}/>;
    case "marquee": return <div key={node.id} className="vs-public-marquee" style={style}><span>{text}　{text}　{text}</span></div>;
    case "accordion": return <details key={node.id} style={style}><summary>{node.label || "More information"}</summary><p>{text}</p>{childList}</details>;
    case "project-grid": return <div key={node.id} className="vs-public-data-grid" style={style}>{projects.map(project => <Link className="vs-public-data-card" key={project.id} href={`/work/${project.id}`}><span>{project.subtitle}</span><strong>{project.title}</strong><p>{project.description}</p>{project.images[0] ? <Image src={project.images[0]} alt={project.title} width={900} height={600} sizes="(max-width: 760px) 100vw, 33vw"/> : null}</Link>)}</div>;
    case "service-grid": return <div key={node.id} className="vs-public-data-grid" style={style}>{services.filter(service => preview || service.published).map(service => <Link className="vs-public-data-card" key={service.id} href={`/services/${service.slug}`}><span>{service.eyebrow}</span><strong>{service.title}</strong><p>{service.summary}</p><small>{service.technologies.slice(0,4).join(" · ")}</small></Link>)}</div>;
    case "contact-form": return <div key={node.id} style={style}><ContactInquiryForm/></div>;
    default: return null;
  }
}

export default async function VisualStudioPublicRenderer({ slug, previewRequested = false }: { slug: string; previewRequested?: boolean }) {
  const cookieStore = await cookies();
  const authorized = previewRequested && verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  const page = authorized ? (await readVisualStudio()).pages.find(item => item.slug === slug) ?? null : await readPublishedVisualStudioPage(slug);
  if (!page || !page.nodes.length) return null;
  const { projects, content } = await getData(Boolean(authorized));
  const profile = content.profile;
  const contact = content.contact;
  const nodes = await Promise.all(page.nodes.map(node => RenderNode({node,preview:Boolean(authorized),profile,contact,projects,services:content.services})));
  return <div className="vs-public-page" data-visual-studio-page={slug}>{nodes}</div>;
}

export async function VisualStudioGlobalSlot({ slot, previewRequested = false }: { slot: "global-header" | "global-footer"; previewRequested?: boolean }) {
  return <VisualStudioPublicRenderer slug={slot} previewRequested={previewRequested}/>;
}
