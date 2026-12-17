import type { SiteSettings } from "./site-settings-types";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteUrl: configuredSiteUrl || "http://localhost:3000",
  siteName: "AmanWebHead",
  pageTitle: "Aman Kumar | AmanWebHead — Senior WordPress & Shopify Developer",
  titleTemplate: "%s | AmanWebHead",
  metaDescription:
    "Aman Kumar is a Senior WordPress and Shopify Developer with 6+ years of experience building custom websites, e-commerce storefronts and digital experiences.",
  keywords: [
    "Aman Kumar",
    "AmanWebHead",
    "Senior WordPress Developer",
    "Shopify Developer",
    "WooCommerce Developer",
    "Shopify Liquid",
    "PHP Developer",
    "E-commerce Development",
    "React and Next.js",
    "GSAP Developer",
    "Website Performance Optimization",
    "Technical SEO",
  ],
  canonicalUrl: "/",
  ogTitle: "Aman Kumar | AmanWebHead — Senior WordPress & Shopify Developer",
  ogDescription:
    "Portfolio of Aman Kumar: WordPress, Shopify, e-commerce development and creative digital experiences.",
  ogImage: "/assets/amanwebhead-social-preview.png",
  twitterTitle: "Aman Kumar | AmanWebHead",
  twitterDescription:
    "WordPress, Shopify, e-commerce and full-stack website projects by Aman Kumar.",
  twitterImage: "/assets/amanwebhead-social-preview.png",
  twitterCard: "summary_large_image",
  faviconPath: "/assets/amanwebhead-icon.png",
  appleIconPath: "/assets/amanwebhead-apple-icon.png",
  schemaName: "Aman Kumar",
  schemaJobTitle: "Senior WordPress & Shopify Developer",
  schemaLocation: "New Delhi, India",
  githubUrl: "https://github.com/nemozxcv",
  linkedinUrl: "https://www.linkedin.com/in/aman-kumar-254a22215/",
  robotsIndex: true,
  robotsFollow: true,
  sitemapEnabled: true,
};
