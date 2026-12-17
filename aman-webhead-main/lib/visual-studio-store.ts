import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { VisualNode, VisualPage, VisualStudioDocument, VisualWidgetType, VisualStyle } from "./visual-studio-types";
const FILE = path.join(process.cwd(), "data", "drafts", "visual-studio.json");
const TYPES: VisualWidgetType[] = ["container","heading","text","image","button","divider","spacer","marquee","accordion","project-grid","service-grid","contact-form"];
const STYLE_KEYS = new Set(["width","maxWidth","minHeight","display","direction","align","justify","gap","padding","margin","color","background","fontSize","fontWeight","lineHeight","textAlign","borderRadius","border","opacity"]);
const DEVICES = ["desktop","tablet","mobile"] as const;
function safeStyle(value: unknown): Partial<Record<"desktop"|"tablet"|"mobile", VisualStyle>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const output: Record<string, VisualStyle> = {};
  for (const device of DEVICES) {
    const raw = (value as Record<string, unknown>)[device];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const style: Record<string, string> = {};
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (!STYLE_KEYS.has(key) || typeof val !== "string" || val.length > 120) continue;
      // Reject CSS injection primitives; values are applied only as inline style properties.
      if (/url\s*\(|expression\s*\(|javascript:|[<>;]/i.test(val)) continue;
      style[key] = val;
    }
    output[device] = style as VisualStyle;
  }
  return output;
}
function safeNode(input: unknown, depth = 0, counter = { value: 0 }): VisualNode {
  if (depth > 8 || ++counter.value > 250) throw new Error("The page structure is too large or deeply nested.");
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid page element.");
  const item = input as Record<string, unknown>;
  const type = TYPES.includes(item.type as VisualWidgetType) ? item.type as VisualWidgetType : "text";
  const id = typeof item.id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(item.id) ? item.id : `node-${counter.value}`;
  const children = Array.isArray(item.children) ? item.children.map((child) => safeNode(child, depth + 1, counter)) : [];
  return {
    id, type, label: typeof item.label === "string" ? item.label.slice(0, 100) : type,
    content: typeof item.content === "string" ? item.content.slice(0, 12000) : "",
    ...(typeof item.href === "string" ? { href: item.href.slice(0, 2048) } : {}),
    ...(typeof item.src === "string" ? { src: item.src.slice(0, 2048) } : {}),
    styles: safeStyle(item.styles), children,
  };
}
export function validateVisualStudio(input: unknown): VisualStudioDocument {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid Visual Studio document.");
  const raw = input as Record<string, unknown>;
  if (!Array.isArray(raw.pages) || raw.pages.length > 30) throw new Error("A maximum of 30 editable pages is supported.");
  const ids = new Set<string>();
  const pages: VisualPage[] = raw.pages.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error("Invalid page entry.");
    const page = entry as Record<string, unknown>;
    const id = typeof page.id === "string" && /^[a-z0-9-]{1,80}$/.test(page.id) ? page.id : "";
    const slug = typeof page.slug === "string" && /^[a-z0-9-]{1,80}$/.test(page.slug) ? page.slug : "";
    if (!id || !slug || ids.has(id)) throw new Error("Each page needs a unique valid ID and slug.");
    ids.add(id);
    const counter = { value: 0 };
    return { id, slug, title: typeof page.title === "string" ? page.title.slice(0, 100) : slug, nodes: Array.isArray(page.nodes) ? page.nodes.map((node) => safeNode(node, 0, counter)) : [], updatedAt: typeof page.updatedAt === "string" ? page.updatedAt : new Date().toISOString() };
  });
  return { version: 1, pages };
}
const sample: VisualStudioDocument = { version: 1, pages: [
  { id:"about", title:"About", slug:"about", updatedAt:new Date(0).toISOString(), nodes:[
    { id:"about-hero", type:"container", label:"About introduction", content:"", styles:{desktop:{display:"flex",direction:"column",gap:"20px",padding:"64px 48px",maxWidth:"1100px"},mobile:{padding:"32px 20px"}}, children:[
      {id:"about-eyebrow",type:"text",label:"Eyebrow",content:"ABOUT AMAN",styles:{desktop:{color:"#B89B58",fontSize:"12px"}},children:[]},
      {id:"about-title",type:"heading",label:"Main heading",content:"Building thoughtful digital experiences.",styles:{desktop:{fontSize:"clamp(36px, 6vw, 76px)",fontWeight:"600",lineHeight:"1.05",color:"#F0EFEB"},mobile:{fontSize:"38px"}},children:[]},
      {id:"about-copy",type:"text",label:"Introduction",content:"A developer-focused introduction can be edited here. Existing custom-coded sections remain untouched until explicitly connected to this builder.",styles:{desktop:{fontSize:"18px",lineHeight:"1.6",color:"#BDB9AF",maxWidth:"680px"}},children:[]}
    ]},
    {id:"about-cta",type:"container",label:"Call to action",content:"",styles:{desktop:{padding:"36px 48px",background:"#22211E",borderRadius:"16px"},mobile:{padding:"24px 20px"}},children:[
      {id:"about-cta-heading",type:"heading",label:"CTA heading",content:"Have a project in mind?",styles:{desktop:{fontSize:"32px",color:"#F0EFEB"}},children:[]},
      {id:"about-cta-button",type:"button",label:"Contact button",content:"Let's talk",href:"/contact",styles:{desktop:{background:"#B89B58",color:"#171613",padding:"12px 20px",borderRadius:"999px"}},children:[]}
    ]}
  ]},
  {id:"services",title:"Services",slug:"services",updatedAt:new Date(0).toISOString(),nodes:[]},
  {id:"experience",title:"Experience",slug:"experience",updatedAt:new Date(0).toISOString(),nodes:[]},
  {id:"contact",title:"Contact",slug:"contact",updatedAt:new Date(0).toISOString(),nodes:[]},
  {id:"global-header",title:"Global Header Sections",slug:"global-header",updatedAt:new Date(0).toISOString(),nodes:[]},
  {id:"global-footer",title:"Global Footer Sections",slug:"global-footer",updatedAt:new Date(0).toISOString(),nodes:[]}
]};
export async function readVisualStudio(): Promise<VisualStudioDocument> {
  await mkdir(path.dirname(FILE), {recursive:true});
  try { const current = validateVisualStudio(JSON.parse(await readFile(FILE,"utf8"))); const defaults = sample.pages.filter(page => !current.pages.some(existing => existing.id === page.id)); if (defaults.length) { const migrated = validateVisualStudio({...current, pages:[...current.pages, ...defaults]}); await writeVisualStudio(migrated); return migrated; } return current; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; await writeVisualStudio(sample); return sample; }
}
export async function writeVisualStudio(input: unknown): Promise<VisualStudioDocument> {
  const value = validateVisualStudio(input); await mkdir(path.dirname(FILE),{recursive:true});
  const temp = `${FILE}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(temp,`${JSON.stringify(value,null,2)}\n`,"utf8"); await rename(temp,FILE); return value;
}
