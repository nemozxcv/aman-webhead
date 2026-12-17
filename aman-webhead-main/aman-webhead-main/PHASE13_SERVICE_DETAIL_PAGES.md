# Phase 13 — Service Detail Pages

## What is included
- Six default service landing pages: WordPress, Shopify, WooCommerce, Custom PHP & APIs, Headless Commerce, and Performance & Technical SEO.
- Dynamic public routes at `/services/[slug]`.
- CMS editor at `/admin/services`.
- Service content is part of `SiteContent`, so existing draft saving, global publish, discard and JSON backup workflows include it automatically.
- Legacy `site-content.json` files without a `services` property receive the new defaults on read; no manual data migration is required.
- Service page SEO metadata and published-only sitemap entries.

## Installation
Extract this patch directly into the existing `amanwebhead-portfolio-v3` project root. No package installation or setup script is required. Restart the Next.js development server after extraction.

## Admin workflow
1. Open `/admin/services`.
2. Edit any service page or add a new page.
3. Save service drafts.
4. Preview using the service manager preview link or `/?preview=1`.
5. Publish through the shared global publishing controls.

## Storage
Service page data is included in `data/site-content.json` and `data/drafts/site-content.json`. Existing backup and restore operations include it because they snapshot the full site-content JSON files.
