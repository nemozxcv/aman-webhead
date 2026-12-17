# AmanWebHead — Enhancement Batch 01

## Included

- Replaces remaining text-only A/W marks with the primary AmanWebHead logo across the homepage, shared content pages, case-study pages, footer, admin login and CMS headers.
- Introduces one reusable `components/BrandLogo.tsx` component.
- Adds a separate CMS-managed `Hero display heading`, defaulting to `AMAN WEBHEAD`. The personal full name remains separate for profile pages, résumé identity and structured data.
- Preserves the five-link navigation, 3-project featured slider, Additional Systems list, laptop showreel, media references and existing motion implementation.

## Install

1. Stop the running Next.js process with `Ctrl+C`.
2. Extract this ZIP directly into the root of `amanwebhead-portfolio-v3`, preserving paths.
3. Run `npm run dev` once from the project root.
4. Open the URL printed by Next.js and inspect the homepage, About page, one case study and `/admin/builder`.

No new npm packages, database migration or JSON rewrite is required. The existing content validator supplies the default hero heading for both published and draft content files that predate this field.

## Edit the hero heading

Open `/admin/builder` → Hero → Brand heading → Hero display heading. It is saved through the existing draft/publish workflow. The personal name remains editable separately under Your professional identity.

## Changed files

- `app/page.tsx`
- `app/admin/login/page.tsx`
- `app/work/[slug]/page.tsx`
- `components/BrandLogo.tsx`
- `components/Footer.tsx`
- `components/PublicContentPage.tsx`
- `components/HeroSection.tsx`
- `components/admin/ServiceManager.tsx`
- `components/admin/AdminDashboard.tsx`
- `components/admin/EmailSettings.tsx`
- `components/admin/OverviewDashboard.tsx`
- `components/admin/LeadInbox.tsx`
- `components/admin/ProfileManager.tsx`
- `components/admin/SiteSettingsManager.tsx`
- `components/admin/PageBuilderManager.tsx`
- `components/admin/BackupManager.tsx`
- `components/admin/MediaLibrary.tsx`
- `lib/site-content-types.ts`
- `lib/site-content-defaults.ts`
- `lib/site-content-store.ts`
- `public/assets/amanwebhead-primary-logo.webp`