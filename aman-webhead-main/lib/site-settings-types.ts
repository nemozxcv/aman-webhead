export type TwitterCardType = "summary" | "summary_large_image";

export interface SiteSettings {
  siteUrl: string;
  siteName: string;
  pageTitle: string;
  titleTemplate: string;
  metaDescription: string;
  keywords: string[];
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  twitterCard: TwitterCardType;
  faviconPath: string;
  appleIconPath: string;
  schemaName: string;
  schemaJobTitle: string;
  schemaLocation: string;
  githubUrl: string;
  linkedinUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  sitemapEnabled: boolean;
}
