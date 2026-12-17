# Phase 11 — Project Detail Pages

This is an update-only patch for the existing AmanWebHead V3 project.

## New public routes

- `/work/{project-id}` — one dedicated case-study page per published project.
- Draft projects are hidden from ordinary visitors.
- Authenticated administrators can preview draft project detail pages by opening `/work/{project-id}?preview=1` while signed in.

## Content source

Detail pages read the existing project content model in `data/projects.json` and the corresponding draft data in `data/drafts/projects.json` for authenticated preview sessions. No new database or content migration is required.

The page uses the existing CMS fields: title, subtitle, description, client, role, year, duration, industry, scope, challenge, approach, outcome, proof points, technology stack, tags, project links, and the mixed image/video media gallery.

## Homepage integration

Featured project cards and additional project panels now include a `Read case study` link. Preview links preserve the `preview=1` query string for authenticated draft review.

## SEO

- Detail pages generate project-specific title and description metadata.
- Canonical URL is based on the configured website origin and `/work/{project-id}`.
- Draft preview metadata is marked `noindex, nofollow` and omits canonical metadata.
- The sitemap includes all published project detail pages when sitemap generation is enabled.

## Installation

Extract the ZIP into the existing `amanwebhead-portfolio-v3` project root. No dependencies or setup scripts are required. Restart the Next.js development server after extraction.
