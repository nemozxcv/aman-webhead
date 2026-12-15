# AmanWebHead CMS — Phase 5: Website Settings & SEO

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## Install

1. Stop the running Next.js development server with `Ctrl+C`.
2. Extract `amanwebhead-cms-phase5-website-settings-patch.zip` directly into the V3 project root.
3. From the project root, run:

   ```powershell
   .\scripts\phase5-apply.ps1
   ```

   The script moves the existing App Router metadata files (`opengraph-image.tsx`, `twitter-image.tsx`, `icon.png`, and `apple-icon.png`) into `.backup\phase5-metadata-files`. This lets the CMS-managed `generateMetadata()` values control social images and icons. The files are preserved for rollback.

4. Start the site again:

   ```powershell
   npm run dev
   ```

5. Sign in and open `/admin/settings`.

## Managed settings

- Website name, production site URL, homepage title and title template
- Meta description, keywords and canonical URL
- Open Graph title, description and image
- X/Twitter title, description, image and card format
- Favicon and Apple touch icon paths
- Person structured data: name, job title, location, GitHub and LinkedIn
- Search indexing, link-following and sitemap switches

Settings are saved to `data/site-settings.json`.

## Image paths

Choose an uploaded image in `/admin/media`, then use its public path in the settings fields. For example:

`/uploads/projects/amanwebhead-social-preview.webp`

A default branded social image and default icons are included under `public/assets/`.

## Domain and SEO launch notes

- Keep `http://localhost:3000` while developing locally.
- Before launch, set Website base URL to the final HTTPS domain.
- Canonical URL is normally `/` for this single-page portfolio.
- Leave Search indexing enabled only when the public website is ready to be indexed.
- The sitemap currently contains the homepage. Add entries if public routes such as project detail pages are introduced later.
- Search and social platforms may cache titles and preview images; use their preview inspection tools to request a refresh after publishing.

## Storage note

The settings file is stored on the local project filesystem, consistent with the current no-database CMS phase. Back it up with `data/projects.json`, `data/site-content.json`, and `public/uploads/`. A production serverless deployment needs persistent storage before CMS edits can be relied on across deployments or instances.
