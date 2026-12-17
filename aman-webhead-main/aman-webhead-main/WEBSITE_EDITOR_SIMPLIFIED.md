# AmanWebHead Website Editor — Simplified Interface Update

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## Install

Extract the ZIP directly into:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

Stop the existing Next.js development server with `Ctrl+C`, then run `npm run dev` once. Open the local URL printed by Next.js and visit `/admin/builder`.

## What changed

The previous 29-item technical page tree has been replaced with seven plain-language homepage sections:

- Hero
- Selected work
- What I build
- Skills
- About
- Contact
- Footer

Choose one section on the left, then use the two clear actions:

- **Edit content** — directly edit the most common text, headings, contact details, skills and capability cards. Project cards and media are managed in the existing Projects and Media modules. Experience and education records remain in Profile Manager.
- **Spacing & layout** — choose the whole section, a column or a named element from a friendly dropdown. Edit Margin and Padding using Top, Right, Bottom and Left, with separate Desktop, Tablet and Mobile settings. Layout gap controls are also available.

The editor saves through the existing site-content draft API. Preview with `/?preview=1` while signed in, then use the existing global publishing controls to publish.

## Data and design safety

No content schema or API migration is required. Changes continue to use `data/site-content.json` and `data/drafts/site-content.json`. Existing public page components and their GSAP/Three.js scenes are not replaced by this update. Only the admin editor component and admin CSS are redesigned; navigation labels are clarified to say `Website editor`.

This is a guided section editor, not a freeform Elementor-style drag-and-drop canvas. It deliberately keeps the existing page structure and animation choreography intact.
