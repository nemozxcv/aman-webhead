# Public UI Polish — Phase 20

## Changes

- Added a shared responsive public-site header with an accessible mobile menu, Escape-key dismissal, active-route state, and resume link.
- Reused the shared header on About, Experience, Services, Contact, and project case-study pages.
- Restored the dedicated `/contact` route and its inquiry form from the earlier Contact Page Phase 2 source package.
- Updated public contact CTAs to navigate to `/contact` instead of relying on the homepage contact anchor.
- Added `/contact` to the sitemap.
- Added consistent footer navigation to the homepage, content pages, and project case studies.
- Preserved existing page content, project descriptions, homepage hero, GSAP, Three.js, Lenis, and existing admin/CMS features.

## Local setup

From the project root:

```powershell
npm ci
npm run dev
```

Open these routes for a smoke test:

- `/`
- `/about`
- `/experience`
- `/services`
- `/services/<an-existing-service-slug>`
- `/work/<an-existing-project-slug>`
- `/contact`

Test the mobile menu at narrow viewport widths, including opening, closing via the button, closing with Escape, and navigating to each route.

## Important local-development note

The inquiry form posts to the existing `/api/inquiries` endpoint. This phase keeps the existing local development lead storage and does not introduce a production database or hosting configuration. Production persistence and Hostinger deployment remain deferred until the website is complete.

## Verification status

Source wiring and expected files were checked. Dependency installation timed out in the packaging environment, so TypeScript, ESLint, production build, and browser tests were not run here. Run the project's scripts locally after extracting the update.
