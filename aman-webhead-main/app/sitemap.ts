import type { MetadataRoute } from "next";
import { readSiteSettings } from "@/lib/site-settings-store";
import { readProjects } from "@/lib/project-store";
import { readSiteContent } from "@/lib/site-content-store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await readSiteSettings();
  if (!settings.sitemapEnabled) return [];

  const canonical = new URL(settings.canonicalUrl, settings.siteUrl).toString();
  const [projects, siteContent] = await Promise.all([readProjects(), readSiteContent()]);
  const projectPages = projects
    .filter((project) => project.published)
    .map((project) => ({
      url: new URL(`/work/${project.id}`, settings.siteUrl).toString(),
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    }));

  const contentPages = ["/about", "/experience", "/services", "/contact"].map((pathname) => ({
    url: new URL(pathname, settings.siteUrl).toString(),
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));

  const servicePages = siteContent.services
    .filter((service) => service.published)
    .map((service) => ({
      url: new URL(`/services/${service.slug}`, settings.siteUrl).toString(),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  return [
    {
      url: canonical,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    ...contentPages,
    ...projectPages,
    ...servicePages,
  ];
}
