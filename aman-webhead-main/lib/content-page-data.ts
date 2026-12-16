import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "./admin-auth";
import { readSiteContent } from "./site-content-store";
import { readDraftSiteContent } from "./draft-content-store";
import { readSiteSettings } from "./site-settings-store";
import type { SiteContent } from "./site-content-types";

export const CONTENT_PAGE_PATHS = ["/about", "/experience", "/services"] as const;

export async function getContentPageData(previewRequested: boolean): Promise<{
  content: SiteContent;
  preview: boolean;
}> {
  const cookieStore = await cookies();
  const preview = previewRequested && verifyAdminSessionToken(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
  );
  const content = preview ? await readDraftSiteContent() : await readSiteContent();
  return { content, preview: Boolean(preview) };
}

export async function buildContentPageMetadata(input: {
  pathname: (typeof CONTENT_PAGE_PATHS)[number];
  title: string;
  description: string;
  preview: boolean;
}): Promise<Metadata> {
  const settings = await readSiteSettings();
  const canonical = new URL(input.pathname, settings.siteUrl).toString();
  const title = `${input.title} | ${settings.siteName}`;
  const image = settings.ogImage || settings.twitterImage;

  return {
    title,
    description: input.description,
    alternates: input.preview ? undefined : { canonical },
    robots: input.preview ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      title,
      description: input.description,
      url: canonical,
      siteName: settings.siteName,
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: settings.twitterCard,
      title,
      description: input.description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
