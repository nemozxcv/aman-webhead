# Phase 8 — CMS Home Dashboard

This update adds a protected workspace overview at `/admin` and moves the existing project editor to `/admin/projects`.

## Included

- Authenticated overview page and `/api/admin/overview` endpoint.
- Published and draft project counts, featured-slot count, and project change status.
- Profile and SEO draft status, plus profile content counts.
- Uploaded media totals, image/video counts, and local media storage size.
- Backup count, latest restore point, and retention limit.
- Recent content-file changes derived from local file modification times, latest backup and latest media asset. This is a file-state timeline, not an actor audit log.
- Links to every CMS module, draft preview, and public portfolio.
- Existing project editor retained at `/admin/projects`.
- Navigation updated throughout the admin modules.

## Apply

Extract the ZIP into the root of `amanwebhead-portfolio-v3`, allowing the included files to overwrite matching files. No dependency installation or setup script is required. Restart the Next.js development server after extraction.

## Local storage

The dashboard reads the existing `data/`, `data/drafts/`, `data/backups/`, and `public/uploads/projects/` folders. It does not write or migrate content. The overview endpoint is protected by the existing admin session cookie and returns `Cache-Control: private, no-store`.

## Routes

- `/admin` — CMS overview
- `/admin/projects` — project editor
- `/admin/profile` — profile and experience
- `/admin/media` — media library
- `/admin/settings` — website settings and SEO
- `/admin/backups` — backup and restore

## Verification

The changed TSX/route files were syntax-transpiled with the installed TypeScript compiler API, CSS delimiter checks passed, and the update ZIP was integrity-tested. A full Next.js production build and browser test still need to be run in the user's installed project.
