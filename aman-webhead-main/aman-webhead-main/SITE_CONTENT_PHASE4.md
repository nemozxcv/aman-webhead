# AmanWebHead CMS — Phase 4: Profile, Experience, Skills and Contact

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project. Extract the ZIP at the project root and allow files to overwrite their existing counterparts.

## Admin page

- `/admin/profile` — profile, experience, education, skills, core disciplines and contact editor.
- `/admin` — project studio.
- `/admin/media` — media library.

## First use

No additional environment variables or dependencies are required. The first public page request to `/api/site-content` or admin request to `/api/admin/site-content` creates `data/site-content.json` from the supplied defaults.

## Content storage

- `data/site-content.json` — editable profile and site-wide content.
- `data/projects.json` — project content managed by the earlier CMS phases.
- `public/uploads/projects/` — uploaded project media from Phase 3.

Back up all three locations. Local disk storage is for local development or a persistent Node.js host; serverless hosting requires persistent storage.

## Public connections

- Hero name, role, experience label, location, LinkedIn and resume links use CMS content.
- About biography, experience history and education use CMS content.
- Skills and What I Build cards use CMS content.
- Contact heading, message, phone, email, social links and button labels use CMS content.
- Footer name and location use CMS content.
- `/llms.txt` is generated from saved content and projects.

## Validation

The store validates URLs, local resume paths, required profile fields, unique IDs, skill duplicates and collection size limits. The split hero requires a full name with at least two words. Keep at least one alternative contact method in addition to email.
