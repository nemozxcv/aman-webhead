# Phase 26 — Visual Studio Publishing Engine

## Included

- Debounced autosave (1.2 seconds) to `data/drafts/visual-studio.json`.
- Page-level Update Page action; it publishes only the selected Visual Studio page to `data/visual-studio/published.json`.
- Publish All action for all Visual Studio pages.
- Independent page status labels: `draft`, `changes`, and `published`.
- Revision snapshots before updating an already-published page and before Publish All.
- Revision history panel with restore-to-draft behaviour.
- Undo / redo controls and Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+Shift+Z shortcuts for in-session canvas edits.
- Admin-authenticated status, publish, revision-list and restore APIs.
- Atomic JSON writes for the published Visual Studio document and revision files.

## Local data locations

- Draft document: `data/drafts/visual-studio.json`
- Published Visual Studio document: `data/visual-studio/published.json`
- Revisions: `data/visual-studio/revisions/<page-id>/`

## Important scope boundary

The published Visual Studio document is an isolated publishing store. Phase 27 must connect the public page renderer to this store for builder-authored pages and add safe hybrid composition with existing custom-coded page sections. Until that integration is completed, updating a Visual Studio page records its published builder document but does not replace the existing custom-coded public route.

The Preview draft control currently previews the builder canvas locally. Phase 27 should provide a true frontend preview route that combines builder content and existing custom sections.

## Local verification

Run:

```powershell
npm run dev
```

Open `/admin/visual-studio`, edit a page and wait approximately 1.2 seconds for autosave. Test Undo/Redo, Preview draft, Update Page, Revisions, Restore, and Publish All.

Then run:

```powershell
npx tsc --noEmit
npm run build
```

The source archive was syntax-transpiled for the modified TypeScript/TSX files. Full application type checking, linting, build, and browser tests were not run in the packaging environment because the project dependencies are not installed there.
