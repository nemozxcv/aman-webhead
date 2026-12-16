export interface SiteProfile {
  fullName: string;
  role: string;
  experienceLabel: string;
  location: string;
  bioParagraphs: string[];
}

export interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  period: string;
  highlights: string[];
}

export interface EducationEntry {
  id: string;
  qualification: string;
  institution: string;
  affiliation: string;
  period: string;
  result: string;
}

export interface DisciplineEntry {
  id: string;
  status: string;
  title: string;
  description: string;
  tags: string[];
  steps: string[];
}


export interface ServiceProcessStep {
  title: string;
  description: string;
}

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface ServicePageEntry {
  id: string;
  slug: string;
  title: string;
  eyebrow: string;
  summary: string;
  intro: string;
  overview: string;
  audience: string[];
  deliverables: string[];
  processSteps: ServiceProcessStep[];
  technologies: string[];
  outcomes: string[];
  faqs: ServiceFaq[];
  metaTitle: string;
  metaDescription: string;
  published: boolean;
}

export interface ContactContent {
  heading: string;
  message: string;
  email: string;
  phone: string;
  github: string;
  linkedin: string;
  resumePath: string;
  emailLabel: string;
  phoneLabel: string;
  githubLabel: string;
  linkedinLabel: string;
  resumeLabel: string;
}

export type BuilderSpacingKey =
  | "marginTop" | "marginRight" | "marginBottom" | "marginLeft"
  | "paddingTop" | "paddingRight" | "paddingBottom" | "paddingLeft"
  | "gap" | "columnGap" | "rowGap";

export type BuilderSpacingValues = Partial<Record<BuilderSpacingKey, string>>;

export interface BuilderResponsiveSpacing {
  desktop?: BuilderSpacingValues;
  tablet?: BuilderSpacingValues;
  mobile?: BuilderSpacingValues;
}

export interface PageBuilderCopy {
  hero: {
    brandHeading: string;
    taglineLead: string;
    taglineHighlightOne: string;
    taglineHighlightTwo: string;
    taglineHighlightThree: string;
    taglineTail: string;
    primaryCta: string;
    linkedinCta: string;
    resumeCta: string;
  };
  projects: { eyebrow: string; headingLead: string; headingAccent: string };
  disciplines: { eyebrow: string; meta: string; headingLead: string; headingAccent: string };
  skills: { eyebrow: string; meta: string; headingLead: string; headingAccent: string; description: string };
  about: { eyebrow: string; headingLead: string; headingAccent: string };
  footer: { stackLine: string };
}

export interface PageBuilderContent {
  copy: PageBuilderCopy;
  styles: Record<string, BuilderResponsiveSpacing>;
}

export interface SiteContent {
  profile: SiteProfile;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: string[];
  disciplines: DisciplineEntry[];
  services: ServicePageEntry[];
  contact: ContactContent;
  pageBuilder: PageBuilderContent;
}
