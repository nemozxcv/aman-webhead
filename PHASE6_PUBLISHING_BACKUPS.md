# AmanWebHead CMS — Phase 6

This update adds an authenticated preview of unpublished projects, automatic content snapshots before CMS saves, and a manual backup/restore screen.

## Admin pages

- `/admin` — project studio; use **Preview drafts** after saving project changes.
- `/admin/backups` — create manual backups and restore a previous content snapshot.

## Preview behavior

Open `/?preview=1` in a browser session where the admin login cookie is present. The API only returns unpublished projects when the signed admin session is valid. Visitors without an admin session continue to receive published projects only. The page displays a small preview-mode banner when the preview is authorized.

Project edits must be saved before opening preview. The profile and settings editors currently save directly to their local JSON stores, so those saved values appear in preview and in the public site immediately.

## Backups

Backups are stored under `data/backups/`. Each snapshot captures the saved JSON records for:

- `projects.json`
- `site-content.json`
- `site-settings.json`

The system retains the newest 30 backups. A backup is created automatically before a project, profile, or website-settings save. Restore validates all three payloads before writing and first creates a safety snapshot of the current state.

Uploaded media under `public/uploads/`, source files, `.env.local`, and the resume PDF are not included. Back up those separately.

## Local storage requirement

This implementation uses the project's local filesystem and is intended for local development or a persistent self-hosted Node.js deployment. It is not suitable for ephemeral serverless storage without moving content and backups to a persistent database/object store.
