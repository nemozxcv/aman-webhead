export interface ProjectLink {
  label: string;
  href: string;
  demo?: boolean;
}

export interface ProjectMedia {
  id: string;
  type: "image" | "video";
  src: string;
  alt: string;
  poster?: string;
}

export type ProjectLayoutPreset = "standard" | "editorial" | "visual-first" | "case-study";

export interface ProjectContent {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  proofPoints: string[];
  tech: string;
  tags: string[];
  github: string;
  links: ProjectLink[];
  images: string[];
  imageAlts: string[];
  media?: ProjectMedia[];
  metric: string;
  pipeline: string[];
  clientName?: string;
  projectYear?: string;
  duration?: string;
  myRole?: string;
  industry?: string;
  scope?: string;
  challenge?: string;
  approach?: string;
  outcome?: string;
  layoutPreset?: ProjectLayoutPreset;
  featured: boolean;
  published: boolean;
}
