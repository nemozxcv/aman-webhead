import type { MetadataRoute } from "next";
import { readSiteSettings } from "@/lib/site-settings-store";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await readSiteSettings();
  return {
    rules: {
      userAgent: "*",
      allow: settings.robotsIndex ? "/" : undefined,
      disallow: settings.robotsIndex ? ["/admin", "/api/admin"] : ["/"],
    },
    ...(settings.sitemapEnabled ? { sitemap: new URL("/sitemap.xml", settings.siteUrl).toString() } : {}),
    host: settings.siteUrl,
  };
}
