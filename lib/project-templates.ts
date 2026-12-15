import type { ProjectContent, ProjectLayoutPreset } from "@/lib/project-types";

export type ProjectTemplateId = "blank" | "shopify-store" | "wordpress-site" | "campaign-landing" | "digital-product";

export interface ProjectTemplate {
  id: ProjectTemplateId;
  label: string;
  description: string;
  preset: Partial<ProjectContent> & { title: string; subtitle: string; layoutPreset: ProjectLayoutPreset };
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "blank",
    label: "Blank project",
    description: "Start with a clean project and add your own details.",
    preset: { title: "Untitled project", subtitle: "Project category", description: "", tech: "", tags: [], metric: "", pipeline: [], layoutPreset: "standard" },
  },
  {
    id: "shopify-store",
    label: "Shopify storefront",
    description: "For e-commerce stores, custom themes and commerce builds.",
    preset: { title: "E-commerce storefront", subtitle: "Shopify / E-commerce", description: "", tech: "Shopify, Liquid", tags: ["Shopify", "Liquid", "E-commerce"], metric: "Custom storefront experience", pipeline: ["DISCOVER", "DESIGN", "DEVELOP", "INTEGRATE", "OPTIMISE"], layoutPreset: "visual-first" },
  },
  {
    id: "wordpress-site",
    label: "WordPress website",
    description: "For corporate, service, hospitality and WooCommerce websites.",
    preset: { title: "WordPress website", subtitle: "WordPress / Website", description: "", tech: "WordPress, PHP", tags: ["WordPress", "PHP", "Responsive Design"], metric: "Responsive website experience", pipeline: ["DISCOVER", "STRUCTURE", "DEVELOP", "INTEGRATE", "OPTIMISE"], layoutPreset: "editorial" },
  },
  {
    id: "campaign-landing",
    label: "Campaign landing page",
    description: "For conversion-focused landing pages and campaign experiences.",
    preset: { title: "Campaign landing page", subtitle: "Landing Page / Campaign", description: "", tech: "Next.js, React, GSAP", tags: ["Landing Page", "Conversion", "Animation"], metric: "Campaign experience", pipeline: ["BRIEF", "WIREFRAME", "BUILD", "MEASURE"], layoutPreset: "case-study" },
  },
  {
    id: "digital-product",
    label: "Digital product",
    description: "For web applications, interactive tools and custom experiences.",
    preset: { title: "Digital product", subtitle: "Application / Interactive Experience", description: "", tech: "React, Next.js, TypeScript", tags: ["React", "Next.js", "TypeScript"], metric: "Interactive product experience", pipeline: ["PLAN", "PROTOTYPE", "ENGINEER", "REFINE"], layoutPreset: "case-study" },
  },
];

export function createProjectFromTemplate(templateId: ProjectTemplateId, id: string): ProjectContent {
  const template = PROJECT_TEMPLATES.find((item) => item.id === templateId) ?? PROJECT_TEMPLATES[0];
  return {
    id,
    title: template.preset.title,
    subtitle: template.preset.subtitle,
    description: template.preset.description ?? "",
    proofPoints: [],
    tech: template.preset.tech ?? "",
    tags: [...(template.preset.tags ?? [])],
    github: "",
    links: [],
    images: [],
    imageAlts: [],
    metric: template.preset.metric ?? "",
    pipeline: [...(template.preset.pipeline ?? [])],
    clientName: "",
    projectYear: "",
    duration: "",
    myRole: "",
    industry: "",
    scope: "",
    challenge: "",
    approach: "",
    outcome: "",
    layoutPreset: template.preset.layoutPreset ?? "standard",
    featured: false,
    published: false,
  };
}
