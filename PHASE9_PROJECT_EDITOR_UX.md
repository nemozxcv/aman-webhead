# Phase 9 — Project Editor UX

This update-only patch improves the project editor and media workflow in the existing `amanwebhead-portfolio-v3` project.

## Included

- Project filters: All, Published, Drafts and Featured.
- Multi-select with Select visible / Clear controls.
- Bulk mark as published, move non-featured projects to drafts, and delete selected non-featured projects.
- Featured projects remain protected and remain published to preserve the three-project cinematic deck.
- Inline media gallery management inside each project editor.
- Searchable media picker using the existing authenticated `/api/admin/media` endpoint.
- Add uploaded images/videos, edit alt descriptions, reorder gallery items and remove items from a project gallery.
- Gallery changes remain in project draft state until Save all changes and global Publish.

## Install

Extract this ZIP directly into the root of `amanwebhead-portfolio-v3`, preserving folders. It overwrites `components/admin/AdminDashboard.tsx` and `app/admin/admin.css` and adds `components/admin/ProjectMediaPicker.tsx`. No dependencies or setup scripts are required. Restart the Next.js development server after extraction.

## Notes

- The cinematic project deck still requires exactly three featured and published projects.
- Bulk deletion excludes featured projects; it only changes the staged draft until the global publish step.
- The media picker uses already-uploaded assets. Upload new files in `/admin/media`.
- The media picker supports up to 20 items per project, matching the server-side project schema.
