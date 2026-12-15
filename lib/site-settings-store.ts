import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_SITE_SETTINGS } from "./site-settings-defaults";
import type { SiteSettings, TwitterCardType } from "./site-settings-types";

const STORE_DIRECTORY = path.join(process.cwd(), "data");
const STORE_FILE = path.join(STORE_DIRECTORY, "site-settings.json");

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

function cleanUrl(value: unknown, field: string, optional = false): string {
  const result = cleanText(value, field, 2048, optional);
  if (!result) return "";
  let url: URL;
  try {
    url = new URL(result);
  } catch {
    throw new Error(`${field} must be a complete URL beginning with https:// or http://.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`${field} must use HTTPS or HTTP.`);
  if (url.username || url.password) throw new Error(`${field} must not contain URL credentials.`);
  return url.toString();
}

function cleanCanonical(value: unknown): string {
  const result = cleanText(value, "Canonical URL", 2048);
  if (result.startsWith("/")) {
    if (result.startsWith("//") || result.includes("..") || result.includes("\\")) {
      throw new Error("Canonical URL must be a safe path beginning with a single slash.");
    }
    return result;
  }
  return cleanUrl(result, "Canonical URL");
}

function cleanImageReference(value: unknown, field: string, optional = true): string {
  const result = cleanText(value, field, 2048, optional);
  if (!result) return "";
  if (result.startsWith("/")) {
    const allowedRoot = result.startsWith("/assets/") || result.startsWith("/uploads/");
    const allowedRootIcon = result === "/icon.png" || result === "/apple-icon.png";
    const segments = result.split("/");
    if (result.startsWith("//") || result.includes("\\") || segments.some((segment) => segment === ".." || segment === ".") || /[%?#<>\\\"']/.test(result)) {
      throw new Error(`${field} must be a safe local path.`);
    }
    if (!allowedRoot && !allowedRootIcon) {
      throw new Error(`${field} must point under /assets/ or /uploads/.`);
    }
    return result;
  }
  return cleanUrl(result, field);
}

function cleanKeywords(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 40) throw new Error("Keywords must contain no more than 40 entries.");
  const result = value.map((item, index) => cleanText(item, `Keyword ${index + 1}`, 60));
  if (new Set(result.map((item) => item.toLowerCase())).size !== result.length) {
    throw new Error("Keywords must not contain duplicates.");
  }
  return result;
}

function cleanBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${field} must be enabled or disabled.`);
  return value;
}

export function validateSiteSettings(input: unknown): SiteSettings {
  if (!isRecord(input)) throw new Error("Website settings are invalid.");
  const twitterCard = input.twitterCard;
  if (twitterCard !== "summary" && twitterCard !== "summary_large_image") {
    throw new Error("Choose a valid Twitter card format.");
  }

  const settings: SiteSettings = {
    siteUrl: (() => {
      const value = cleanUrl(input.siteUrl, "Website URL");
      const url = new URL(value);
      if (url.pathname !== "/" || url.search || url.hash) {
        throw new Error("Website URL must be the domain origin only, for example https://yourdomain.com.");
      }
      return url.origin;
    })(),
    siteName: cleanText(input.siteName, "Website name", 100),
    pageTitle: cleanText(input.pageTitle, "Homepage title", 180),
    titleTemplate: cleanText(input.titleTemplate, "Title template", 180),
    metaDescription: cleanText(input.metaDescription, "Meta description", 320),
    keywords: cleanKeywords(input.keywords),
    canonicalUrl: cleanCanonical(input.canonicalUrl),
    ogTitle: cleanText(input.ogTitle, "Open Graph title", 180),
    ogDescription: cleanText(input.ogDescription, "Open Graph description", 320),
    ogImage: cleanImageReference(input.ogImage, "Open Graph image"),
    twitterTitle: cleanText(input.twitterTitle, "Twitter title", 180),
    twitterDescription: cleanText(input.twitterDescription, "Twitter description", 320),
    twitterImage: cleanImageReference(input.twitterImage, "Twitter image"),
    twitterCard: twitterCard as TwitterCardType,
    faviconPath: cleanImageReference(input.faviconPath, "Favicon path"),
    appleIconPath: cleanImageReference(input.appleIconPath, "Apple touch icon path"),
    schemaName: cleanText(input.schemaName, "Structured data name", 100),
    schemaJobTitle: cleanText(input.schemaJobTitle, "Structured data job title", 140),
    schemaLocation: cleanText(input.schemaLocation, "Structured data location", 140),
    githubUrl: cleanUrl(input.githubUrl, "GitHub URL", true),
    linkedinUrl: cleanUrl(input.linkedinUrl, "LinkedIn URL", true),
    robotsIndex: cleanBoolean(input.robotsIndex, "Search indexing"),
    robotsFollow: cleanBoolean(input.robotsFollow, "Link following"),
    sitemapEnabled: cleanBoolean(input.sitemapEnabled, "Sitemap"),
  };

  if (!settings.githubUrl && !settings.linkedinUrl) {
    throw new Error("Add at least one public profile URL for Person structured data.");
  }
  if (!settings.titleTemplate.includes("%s")) {
    throw new Error("Title template must include %s where the page title should appear.");
  }
  return settings;
}

export async function readSiteSettings(): Promise<SiteSettings> {
  await mkdir(STORE_DIRECTORY, { recursive: true });
  try {
    const raw = await readFile(STORE_FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return validateSiteSettings(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeFile(STORE_FILE, `${JSON.stringify(DEFAULT_SITE_SETTINGS, null, 2)}\n`, {
      encoding: "utf8",
      flag: "wx",
    }).catch(async (writeError) => {
      if ((writeError as NodeJS.ErrnoException).code !== "EEXIST") throw writeError;
    });
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function writeSiteSettings(input: unknown): Promise<SiteSettings> {
  const settings = validateSiteSettings(input);
  await mkdir(STORE_DIRECTORY, { recursive: true });
  const temporary = `${STORE_FILE}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  await rename(temporary, STORE_FILE);
  return settings;
}
