# Phase 12 — Global Navigation & Content Pages

This update adds three public content pages that use the existing Site Content CMS data:

- `/about` — profile biography, education and technology skills.
- `/experience` — professional experience and education.
- `/services` — the existing core-discipline cards and skills/toolkit.

Content is read from `data/site-content.json` for visitors and `data/drafts/site-content.json` for an authenticated admin preview requested with `?preview=1`. The existing Profile CMS remains the editor for these fields; use its global publishing controls to publish changes.

Navigation:
- The homepage keeps its existing Projects, Skills, About-section and Contact links. A compact **More** menu links to the new pages.
- The homepage mobile menu includes the same routes.
- Each new content page has shared Work / About / Experience / Services / Contact navigation and a Resume link.

SEO:
- Each page generates a route-specific title, description, canonical URL, Open Graph data and X/Twitter card metadata.
- Authenticated draft previews are marked `noindex, nofollow` and do not declare a canonical URL.
- `/about`, `/experience` and `/services` are added to the sitemap when sitemap output is enabled.

The page content is not duplicated into a second CMS schema. It uses the existing Profile, Experience, Education, Skills and Core Disciplines fields to keep the public content synchronized with the current CMS workflow.
