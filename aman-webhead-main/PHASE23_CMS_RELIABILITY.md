# Phase 23 — CMS Reliability Fixes

This phase hardens the existing local-first CMS without introducing hosting, database, or deployment work.

## Changes

### Project gallery draft integrity
- Media Library gallery attach, update, and remove operations now read and write `data/drafts/projects.json` through the existing draft store.
- Gallery changes no longer write directly to published `data/projects.json`.
- The Media Library confirms that gallery changes are drafts and must be published through the existing publish workflow.
- Deleting an uploaded asset checks both published and draft project references so an asset used by either version cannot be removed accidentally.

### Upload validation
- Image and video uploads are checked using file signatures (magic bytes), not only filename extensions and browser-provided MIME types.
- Supported upload formats remain JPEG, PNG, WebP, AVIF, GIF, MP4, and WebM.
- SVG is not accepted as an uploaded file; bundled SVG assets can still be referenced where the existing gallery validator permits them.

### Backup and restore
- Backup snapshots now include published project/profile/settings JSON and the three corresponding draft JSON files when present.
- Manual backups and pre-publish backups include a copy of files in `public/uploads/projects/`.
- Media backups have a 500 MB total limit and a 100 MB per-file limit.
- Backup retention is 20 snapshots.
- Restore validates published and draft content before modifying current content, creates a safety snapshot, restores backed-up media, then restores content and draft state.
- Older backups remain readable. Backups created before this phase do not contain draft snapshots or media; restoring those resets drafts to the restored published content.
- Restoring media adds/replaces files from the selected snapshot but does not delete newer files that are not part of that snapshot.

## Local verification
- TypeScript transpile/syntax checks passed for all modified TypeScript and TSX files.
- Full `tsc --noEmit` could not run because the supplied `node_modules` type packages are incomplete.
- `npm run lint` could not run because ESLint is not installed in the supplied dependencies.
- `npm ci --ignore-scripts --no-audit --no-fund` timed out in this environment.
- No live browser, admin session, upload, publish, or restore end-to-end test was run here.

## Manual regression checklist
1. Sign in to `/admin`.
2. Open `/admin/media`, attach an image to a project, and verify the notice says it is saved as a draft.
3. Confirm the public project gallery remains unchanged before publishing.
4. Open `/admin/projects` and verify the draft gallery item is present.
5. Use the existing publish workflow and verify the public project gallery updates.
6. Upload a valid JPEG/PNG/WebP/AVIF/GIF/MP4/WebM file.
7. Try renaming a non-image file to `.jpg`; upload should be rejected.
8. Create a manual backup and confirm its summary reports media count.
9. Change a project draft and create another backup.
10. Restore the earlier backup and verify published content, draft state, and backed-up media are restored.
11. Confirm an uploaded file referenced by either published or draft project cannot be deleted.

## Local-first scope
No Vercel or Hostinger settings, cloud database, production SMTP, or deployment configuration was added in this phase.
