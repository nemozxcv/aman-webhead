# AmanWebHead — Aman Kumar Portfolio

A cinematic, motion-led portfolio for Aman Kumar, Senior WordPress & Shopify Developer. The experience combines an interactive 3D laptop hero, GSAP/ScrollTrigger chapter transitions, Lenis smooth scrolling, a Matter.js skill cloud and an editorial project deck.

## Portfolio content

- **Identity:** Aman Kumar / AmanWebHead
- **Positioning:** Senior WordPress & Shopify Developer with 6+ years of professional experience
- **Location:** New Delhi, India
- **Selected work:** BlisseAllure, Fort Rampura, Four Sigmatic US, Ricky Tasha, LuxeLume India, Pams Bakery and IJS Coding
- **Experience:** Kaccha Mango Pvt Ltd. (May 2025–Present); Get Digital Pvt Ltd. (February 2020–April 2025)

## Experience highlights

The resume supplied for this portfolio reports the following outcomes: a WooCommerce storefront load-time reduction from 12 seconds to 2.7 seconds; 50%+ average page-load-time reductions across a client portfolio; a 30% reduction in repeat landing-page build time through a reusable component library; and a 25% improvement in average organic search visibility through technical SEO work.

## Tech Stack

- **Framework:** Next.js 16 · React 19 · TypeScript
- **3D / graphics:** Three.js · React Three Fiber · Drei · Draco GLB
- **Motion:** GSAP · ScrollTrigger · Lenis · Matter.js
- **Styling:** Hand-written CSS in `app/globals.css` and `app/evolution.css`
- **Typography:** Plus Jakarta Sans · JetBrains Mono · Instrument Serif

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production application |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run capture:header` | Regenerate the laptop-screen header texture |
| `npm run images:downscale` | Downscale project images with Sharp |

## Content and assets

- Portfolio projects and capability cards: `lib/data.ts`
- Hero identity and messaging: `components/HeroSection.tsx`
- About/profile copy: `components/AboutSection.tsx`
- Animated terminal profile: `components/TerminalBlock.tsx`
- Contact links: `components/ContactSection.tsx`
- Resume: `public/assets/Aman_Kumar_Resume.pdf`
- Project cover artwork: `public/assets/project-covers/`

Project cover artwork is illustrative placeholder artwork rather than a screenshot of each live site. Replace these covers with approved screenshots or project photography before the final public launch.

## Site URL

Set `NEXT_PUBLIC_SITE_URL` to the final production domain. It currently falls back to `http://localhost:3000` for local development.

```bash
# .env.local
NEXT_PUBLIC_SITE_URL=https://your-production-domain.example
```

## Deployment

The project can be deployed as a standard Next.js application. Configure `NEXT_PUBLIC_SITE_URL` in the deployment environment before publishing so canonical metadata, sitemap and robots references use the final domain.

## Upstream source and licensing

This working copy was adapted from a publicly accessible third-party repository that did not include a LICENSE file in the supplied archive. Public availability is not a reuse license. Before publishing, redistributing or using this derivative commercially, obtain permission from the original author or replace the inherited source with independently licensed/original code. The custom AmanWebHead content, project-cover SVGs and supplied resume in this working copy do not change the upstream code's licensing status.

## CMS publishing workflow

The CMS uses a global draft/publish workflow. Admin saves are staged under `data/drafts/`; the public site continues reading the published JSON files under `data/` until **Publish all changes** is selected. See `PHASE7_GLOBAL_PUBLISHING.md` for the workflow and preview behavior.
