# Phase 19 — Dedicated Contact Experience

## Implemented

- Added the public `/contact` route.
- Reused the existing public content page shell, profile data, resume path, and contact details from the CMS.
- Added an inline project inquiry form using the existing `/api/inquiries` endpoint.
- Added optional project timeline and reference URL fields. These are appended to the submitted project brief so they remain compatible with the current lead record schema.
- Added direct email, phone, LinkedIn, GitHub, and resume links only when configured in the CMS.
- Updated the shared public content navigation to use `/contact` and mark it as the active route.
- Updated project, service, experience, and homepage contact CTAs to open `/contact`.
- Added `/contact` to the XML sitemap.
- Set the committed site settings URL to `https://aman-webhead.vercel.app` so generated metadata and sitemap URLs do not use localhost by default.

## Important production limitation

The inquiry endpoint still writes leads through `lib/lead-store.ts` to `data/leads.json`, and its rate limiter is process-local memory. This is not reliable persistent storage or shared rate limiting on Vercel serverless deployments.

Before relying on this form for production leads, configure a persistent database (for example, managed PostgreSQL) and a shared rate limiter. Preserve the existing admin lead workflow and migrate any existing `data/leads.json` records before switching storage. This phase intentionally does not pretend that a database has been provisioned or connected without credentials.

## Validation status

- Source-level route, navigation, form, and sitemap changes completed.
- Automated lint, TypeScript, production build, and browser tests were not run in this environment because dependency installation did not complete.
- Run `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm run test:e2e` locally before deployment.
