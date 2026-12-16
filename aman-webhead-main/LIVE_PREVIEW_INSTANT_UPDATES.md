# AmanWebHead — Live Preview Instant Updates

Update-only patch for the existing `amanwebhead-portfolio-v3` project.

## Install

Extract this ZIP directly into:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

Stop the running Next.js dev server with `Ctrl+C`, extract the ZIP into the project root, then run `npm run dev` once.

## What changes

- The authenticated editor iframe receives the current in-memory site content while the admin edits.
- Text, profile/contact fields, skills, capability content and responsive spacing update in the preview without saving or reloading.
- Updates are debounced by 90 ms while typing to avoid flooding the iframe with messages.
- The preview sends an acknowledgement after the next paint; the editor shows `Preview updated live`.
- Saving still writes a draft through the existing admin API. Publishing still uses the existing global publishing workflow.
- Closing and reopening the preview starts a fresh authenticated preview session.

## Security and scope

- The bridge activates only on `/?preview=1&builder=1` and only after the existing admin preview endpoint confirms an authenticated session.
- Parent/iframe messages require same-origin and the expected iframe window source.
- The bridge validates the incoming content shape before dispatching the in-memory update event.
- Preview updates are not written to disk or public storage until the user saves the draft.
- Public visitor pages do not receive the editor bridge or live update listener.
- This update covers the website-builder `SiteContent` fields and spacing. Project records, service records and SEO settings continue to use their existing dedicated CMS editors.

## Files

- `components/admin/PageBuilderManager.tsx`
- `components/EditorPreviewBridge.tsx`
- `app/page.tsx`

No package dependencies, data migrations or environment variables are required.
