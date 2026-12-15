# Phase 7 — Global Draft & Publishing Workflow

This patch changes the CMS save model to a two-stage workflow.

## Content files

- Published website content remains in `data/projects.json`, `data/site-content.json`, and `data/site-settings.json`.
- Working drafts are stored in `data/drafts/projects.json`, `data/drafts/site-content.json`, and `data/drafts/site-settings.json`.
- The draft files are initialized from the published files when first accessed by the admin CMS.

## Workflow

1. Save changes in Projects, Site Profile, or Website Settings. These saves now update drafts only.
2. Use `Preview drafts` to inspect all saved draft content. The preview APIs return drafts only when a valid signed admin session cookie is present.
3. Use `Publish all changes` in the workflow panel to validate and publish all three content areas together. A pre-publish backup is created first.
4. Use `Discard drafts` to replace all draft files with the current published content.

## Security and behavior

- Public API requests without an authenticated preview session receive published content only.
- Unauthenticated `?preview=1` requests receive normal published content.
- Admin draft and publishing APIs require the signed admin session cookie.
- Project validation still enforces exactly three featured projects and requires featured projects to remain published.
- A restore from the Phase 6 backup page resets draft files to the restored published version.
- Site title and meta description are also updated in the browser tab during an authenticated preview. Search/social metadata remains published until publication.

## Storage and deployment

This implementation uses the project's local filesystem. It is suitable for local development and a persistent Node.js host with writable storage. A serverless deployment needs shared persistent storage before relying on the CMS for production edits.
