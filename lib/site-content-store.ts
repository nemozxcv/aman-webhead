import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_SITE_CONTENT } from "./site-content-defaults";
import type {
  ContactContent,
  DisciplineEntry,
  EducationEntry,
  ExperienceEntry,
  SiteContent,
  SiteProfile,
  ServicePageEntry,
  PageBuilderContent,
  BuilderSpacingKey,
} from "./site-content-types";

const STORE_DIRECTORY = path.join(process.cwd(), "data");
const STORE_FILE = path.join(STORE_DIRECTORY, "site-content.json");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, field: string, max: number, optional = false): string {
  if (optional && (value === "" || value === null || value === undefined)) return "";
  if (typeof value !== "string") throw new Error(`${field} must be text.`);
  const result = value.trim();
  if ((!optional && !result) || result.length > max) {
    throw new Error(`${field} is required and must be ${max} characters or fewer.`);
  }
  return result;
}

function cleanLines(value: unknown, field: string, maxItems: number, maxLength: number, minItems = 0): string[] {
  if (!Array.isArray(value) || value.length < minItems || value.length > maxItems) {
    throw new Error(`${field} must contain ${minItems ? `at least ${minItems} and ` : ""}no more than ${maxItems} entries.`);
  }
  return value.map((entry, index) => cleanText(entry, `${field} item ${index + 1}`, maxLength));
}

function cleanUrl(value: unknown, field: string, optional = false): string {
  const result = cleanText(value, field, 2048, optional);
  if (!result) return "";
  let url: URL;
  try { url = new URL(result); } catch { throw new Error(`${field} must be a complete URL.`); }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`${field} must use http or https.`);
  return url.toString();
}

function cleanLocalPath(value: unknown, field: string): string {
  const result = cleanText(value, field, 1024);
  if ((!result.startsWith("/assets/") && !result.startsWith("/uploads/")) || result.includes("..") || result.includes("\\")) {
    throw new Error(`${field} must be a safe local path under /assets/ or /uploads/.`);
  }
  return result;
}

function cleanId(value: unknown, field: string): string {
  const result = cleanText(value, field, 64);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result)) throw new Error(`${field} must use lowercase letters, numbers and hyphens.`);
  return result;
}


function validateServicePages(value: unknown): ServicePageEntry[] {
  const source = value === undefined ? DEFAULT_SITE_CONTENT.services : value;
  if (!Array.isArray(source) || source.length < 1 || source.length > 12) {
    throw new Error("Add between 1 and 12 service detail pages.");
  }
  const services: ServicePageEntry[] = source.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Service ${index + 1} is invalid.`);
    const id = cleanId(entry.id, `Service ${index + 1} ID`);
    const slug = cleanId(entry.slug, `Service ${index + 1} URL slug`);
    if (typeof entry.published !== "boolean" && entry.published !== undefined) {
      throw new Error(`Service ${index + 1} published status must be true or false.`);
    }
    if (!Array.isArray(entry.processSteps) || entry.processSteps.length < 2 || entry.processSteps.length > 8) {
      throw new Error(`Service ${index + 1} must have between 2 and 8 process steps.`);
    }
    const processSteps = entry.processSteps.map((step, stepIndex) => {
      if (!isRecord(step)) throw new Error(`Service ${index + 1} process step ${stepIndex + 1} is invalid.`);
      return {
        title: cleanText(step.title, `Service ${index + 1} process title ${stepIndex + 1}`, 80),
        description: cleanText(step.description, `Service ${index + 1} process description ${stepIndex + 1}`, 500),
      };
    });
    if (!Array.isArray(entry.faqs) || entry.faqs.length > 10) {
      throw new Error(`Service ${index + 1} can have no more than 10 FAQs.`);
    }
    const faqs = entry.faqs.map((faq, faqIndex) => {
      if (!isRecord(faq)) throw new Error(`Service ${index + 1} FAQ ${faqIndex + 1} is invalid.`);
      return {
        question: cleanText(faq.question, `Service ${index + 1} FAQ question ${faqIndex + 1}`, 220),
        answer: cleanText(faq.answer, `Service ${index + 1} FAQ answer ${faqIndex + 1}`, 1000),
      };
    });
    return {
      id, slug,
      title: cleanText(entry.title, `Service ${index + 1} title`, 120),
      eyebrow: cleanText(entry.eyebrow, `Service ${index + 1} eyebrow`, 100),
      summary: cleanText(entry.summary, `Service ${index + 1} summary`, 500),
      intro: cleanText(entry.intro, `Service ${index + 1} introduction`, 1000),
      overview: cleanText(entry.overview, `Service ${index + 1} overview`, 1800),
      audience: cleanLines(entry.audience, `Service ${index + 1} audience`, 8, 220, 1),
      deliverables: cleanLines(entry.deliverables, `Service ${index + 1} deliverables`, 12, 220, 1),
      processSteps,
      technologies: cleanLines(entry.technologies, `Service ${index + 1} technologies`, 24, 60, 1),
      outcomes: cleanLines(entry.outcomes, `Service ${index + 1} outcomes`, 8, 400, 1),
      faqs,
      metaTitle: cleanText(entry.metaTitle, `Service ${index + 1} meta title`, 180, true),
      metaDescription: cleanText(entry.metaDescription, `Service ${index + 1} meta description`, 320, true),
      published: entry.published !== false,
    };
  });
  if (new Set(services.map((item) => item.id)).size !== services.length) throw new Error("Service IDs must be unique.");
  if (new Set(services.map((item) => item.slug)).size !== services.length) throw new Error("Service URL slugs must be unique.");
  return services;
}


const BUILDER_NODE_IDS = new Set([
  "hero.section", "hero.column.content", "hero.column.visual", "hero.element.heading",
  "hero.element.tagline", "hero.element.description", "hero.element.actions",
  "projects.section", "projects.column.header", "projects.element.heading",
  "disciplines.section", "disciplines.element.heading", "disciplines.column.grid",
  "skills.section", "skills.element.heading", "skills.element.description",
  "about.section", "about.column.content", "about.column.terminal", "about.element.heading", "about.element.bio",
  "contact.section", "contact.column.content", "contact.element.heading", "contact.element.message", "contact.element.actions",
  "footer.section", "footer.column.row", "footer.element.stack",
]);
const BUILDER_SPACING_KEYS: BuilderSpacingKey[] = [
  "marginTop", "marginRight", "marginBottom", "marginLeft",
  "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
  "gap", "columnGap", "rowGap",
];
const BUILDER_CSS_LENGTH = /^-?(?:\d+(?:\.\d+)?)(?:px|rem|%|vw|vh)$/i;

function cleanBuilderLength(value: unknown, field: string, allowNegative: boolean): string {
  if (value === "" || value === undefined || value === null) return "";
  if (typeof value !== "string" || (!BUILDER_CSS_LENGTH.test(value) && value !== "0")) {
    throw new Error(`${field} must be a numeric CSS length such as 24px, 1.5rem or 4%.`);
  }
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number) || Math.abs(number) > 2000) throw new Error(`${field} must be between -2000 and 2000 CSS units.`);
  if (!allowNegative && number < 0) throw new Error(`${field} cannot be negative.`);
  return value;
}

function validatePageBuilder(value: unknown): PageBuilderContent {
  const fallback = DEFAULT_SITE_CONTENT.pageBuilder;
  const source = isRecord(value) ? value : {};
  const copySource = isRecord(source.copy) ? source.copy : {};
  const readGroup = (group: string, keys: string[]) => {
    const raw = isRecord(copySource[group]) ? copySource[group] : {};
    const base = (fallback.copy as unknown as Record<string, Record<string, string>>)[group];
    const result: Record<string, string> = {};
    for (const key of keys) {
      const candidate = raw[key] === undefined ? base[key] : raw[key];
      const longText = key.toLowerCase().includes("description") || key.toLowerCase().includes("tail");
      result[key] = cleanText(candidate, `Page builder ${group} ${key}`, longText ? 700 : 220);
    }
    return result;
  };
  const copy = {
    hero: readGroup("hero", ["taglineLead", "taglineHighlightOne", "taglineHighlightTwo", "taglineHighlightThree", "taglineTail", "primaryCta", "linkedinCta", "resumeCta"]),
    projects: readGroup("projects", ["eyebrow", "headingLead", "headingAccent"]),
    disciplines: readGroup("disciplines", ["eyebrow", "meta", "headingLead", "headingAccent"]),
    skills: readGroup("skills", ["eyebrow", "meta", "headingLead", "headingAccent", "description"]),
    about: readGroup("about", ["eyebrow", "headingLead", "headingAccent"]),
    footer: readGroup("footer", ["stackLine"]),
  } as PageBuilderContent["copy"];

  const stylesSource = isRecord(source.styles) ? source.styles : {};
  const styles: PageBuilderContent["styles"] = {};
  for (const [nodeId, rawResponsive] of Object.entries(stylesSource)) {
    if (!BUILDER_NODE_IDS.has(nodeId)) throw new Error(`Unknown page builder node: ${nodeId}.`);
    if (!isRecord(rawResponsive)) throw new Error(`Spacing settings for ${nodeId} are invalid.`);
    const responsive: PageBuilderContent["styles"][string] = {};
    for (const device of ["desktop", "tablet", "mobile"] as const) {
      const deviceSource = rawResponsive[device];
      if (deviceSource === undefined) continue;
      if (!isRecord(deviceSource)) throw new Error(`${device} spacing for ${nodeId} is invalid.`);
      const values: Record<string, string> = {};
      for (const key of BUILDER_SPACING_KEYS) {
        if (deviceSource[key] === undefined) continue;
        values[key] = cleanBuilderLength(
          deviceSource[key],
          `${nodeId} ${device} ${key}`,
          key.startsWith("margin"),
        );
      }
      responsive[device] = values;
    }
    styles[nodeId] = responsive;
  }
  return { copy, styles };
}

export function validateSiteContent(input: unknown): SiteContent {
  if (!isRecord(input)) throw new Error("Site content is invalid.");
  if (!isRecord(input.profile) || !isRecord(input.contact)) throw new Error("Profile and contact details are required.");

  const profileInput = input.profile;
  const profile: SiteProfile = {
    fullName: cleanText(profileInput.fullName, "Full name", 80),
    role: cleanText(profileInput.role, "Professional title", 120),
    experienceLabel: cleanText(profileInput.experienceLabel, "Experience label", 80),
    location: cleanText(profileInput.location, "Location", 120),
    bioParagraphs: cleanLines(profileInput.bioParagraphs, "Biography paragraphs", 8, 1200, 1),
  };

  if (!Array.isArray(input.experience) || input.experience.length < 1 || input.experience.length > 12) {
    throw new Error("Add between 1 and 12 professional experience entries.");
  }
  if (profile.fullName.split(/\s+/).length < 2) {
    throw new Error("Full name must contain at least a first and last name for the animated hero heading.");
  }

  const experience: ExperienceEntry[] = input.experience.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Experience entry ${index + 1} is invalid.`);
    return {
      id: cleanId(entry.id, `Experience ${index + 1} ID`),
      role: cleanText(entry.role, `Experience ${index + 1} role`, 140),
      company: cleanText(entry.company, `Experience ${index + 1} company`, 140),
      period: cleanText(entry.period, `Experience ${index + 1} period`, 100),
      highlights: cleanLines(entry.highlights, `Experience ${index + 1} highlights`, 8, 500),
    };
  });
  if (new Set(experience.map((entry) => entry.id)).size !== experience.length) throw new Error("Experience IDs must be unique.");

  if (!Array.isArray(input.education) || input.education.length < 1 || input.education.length > 10) {
    throw new Error("Add between 1 and 10 education entries.");
  }
  const education: EducationEntry[] = input.education.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Education entry ${index + 1} is invalid.`);
    return {
      id: cleanId(entry.id, `Education ${index + 1} ID`),
      qualification: cleanText(entry.qualification, `Education ${index + 1} qualification`, 160),
      institution: cleanText(entry.institution, `Education ${index + 1} institution`, 180),
      affiliation: cleanText(entry.affiliation, `Education ${index + 1} affiliation`, 180, true),
      period: cleanText(entry.period, `Education ${index + 1} period`, 100, true),
      result: cleanText(entry.result, `Education ${index + 1} result`, 80, true),
    };
  });
  if (new Set(education.map((entry) => entry.id)).size !== education.length) throw new Error("Education IDs must be unique.");

  const skills = cleanLines(input.skills, "Skills", 100, 60, 1);
  if (new Set(skills.map((skill) => skill.toLowerCase())).size !== skills.length) throw new Error("Skills must not contain duplicates.");

  if (!Array.isArray(input.disciplines) || input.disciplines.length < 1 || input.disciplines.length > 8) {
    throw new Error("Add between 1 and 8 core disciplines.");
  }
  const disciplines: DisciplineEntry[] = input.disciplines.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Discipline ${index + 1} is invalid.`);
    return {
      id: cleanId(entry.id, `Discipline ${index + 1} ID`),
      status: cleanText(entry.status, `Discipline ${index + 1} status`, 60),
      title: cleanText(entry.title, `Discipline ${index + 1} title`, 100),
      description: cleanText(entry.description, `Discipline ${index + 1} description`, 800),
      tags: cleanLines(entry.tags, `Discipline ${index + 1} tags`, 12, 40),
      steps: cleanLines(entry.steps, `Discipline ${index + 1} steps`, 8, 32, 2),
    };
  });
  if (new Set(disciplines.map((entry) => entry.id)).size !== disciplines.length) throw new Error("Discipline IDs must be unique.");

  const services = validateServicePages(input.services);

  const contactInput = input.contact;
  const contact: ContactContent = {
    heading: cleanText(contactInput.heading, "Contact heading", 80),
    message: cleanText(contactInput.message, "Contact message", 600),
    email: cleanText(contactInput.email, "Contact email", 180),
    phone: cleanText(contactInput.phone, "Contact phone", 60, true),
    github: cleanUrl(contactInput.github, "GitHub URL", true),
    linkedin: cleanUrl(contactInput.linkedin, "LinkedIn URL", true),
    resumePath: cleanLocalPath(contactInput.resumePath, "Resume path"),
    emailLabel: cleanText(contactInput.emailLabel, "Email button label", 80),
    phoneLabel: cleanText(contactInput.phoneLabel, "Phone button label", 80),
    githubLabel: cleanText(contactInput.githubLabel, "GitHub button label", 80),
    linkedinLabel: cleanText(contactInput.linkedinLabel, "LinkedIn button label", 80),
    resumeLabel: cleanText(contactInput.resumeLabel, "Resume button label", 80),
  };
  if (!/^\S+@\S+\.\S+$/.test(contact.email)) throw new Error("Enter a valid contact email address.");
  if (!contact.github && !contact.linkedin && !contact.phone) throw new Error("Keep at least one alternative contact method.");

  const pageBuilder = validatePageBuilder(input.pageBuilder);

  return { profile, experience, education, skills, disciplines, services, contact, pageBuilder };
}

export async function readSiteContent(): Promise<SiteContent> {
  await mkdir(STORE_DIRECTORY, { recursive: true });
  try {
    const raw = await readFile(STORE_FILE, "utf8");
    return validateSiteContent(JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeFile(STORE_FILE, `${JSON.stringify(DEFAULT_SITE_CONTENT, null, 2)}\n`, { encoding: "utf8", flag: "wx" }).catch(async (writeError) => {
      if ((writeError as NodeJS.ErrnoException).code !== "EEXIST") throw writeError;
    });
    return DEFAULT_SITE_CONTENT;
  }
}

export async function writeSiteContent(input: unknown): Promise<SiteContent> {
  const content = validateSiteContent(input);
  await mkdir(STORE_DIRECTORY, { recursive: true });
  const temporary = `${STORE_FILE}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(content, null, 2)}\n`, "utf8");
  await rename(temporary, STORE_FILE);
  return content;
}
