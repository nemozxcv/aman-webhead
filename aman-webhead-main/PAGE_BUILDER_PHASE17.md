# AmanWebHead Visual Page Builder — Phase 17

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## Install

Extract the ZIP directly into:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

The ZIP preserves the project-relative folder structure (`app/`, `components/`, `lib/`). It does not contain a nested project folder, `node_modules`, or `.next`.

After extraction, stop the currently running Next.js development server with `Ctrl+C` and start it once:

```powershell
cd C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3
npm run dev
```

Do not launch a second `npm run dev` while the first server is still running. Open the URL printed by Next.js, then visit `/admin/builder`.

## What the builder controls

- Hero tagline phrases and hero button labels.
- Selected Work eyebrow and heading.
- Core Disciplines heading, eyebrow and metadata.
- Skills heading, eyebrow, metadata and description.
- About section heading and eyebrow.
- Footer technology line.
- Section, column and element spacing on the existing homepage.

The profile name, professional title, location, biography, experience, education and contact details remain editable in the existing Profile manager. Project cards and project galleries remain editable in Projects and Media. Core discipline card content remains in the Profile / Core Disciplines editor.

## Spacing controls

Select a node in the Page Structure tree, open **Spacing & CSS**, then choose Desktop, Tablet or Mobile. Set margin, padding and layout gap values independently per breakpoint.

Accepted examples: `32px`, `1.5rem`, `4%`, `2vw`, `0`. Leave a field empty to inherit the theme value. Negative values are accepted only for margins. Arbitrary CSS, selectors, `url()`, `calc()` and script-like values are not accepted.

The selected CSS is applied to the corresponding rendered element using its `data-builder-node` marker.

## Draft and publishing workflow

1. Edit content or spacing in `/admin/builder`.
2. Click **Save page draft**.
3. Use **Preview drafts** to inspect the homepage at `/?preview=1` while signed in.
4. Publish from the existing global publishing panel when satisfied.

The builder uses the existing `data/site-content.json` and `data/drafts/site-content.json` content stores. Existing site-content files without a `pageBuilder` property are supported; default builder values are supplied automatically. No manual migration or new npm package is required.

## Scope and design constraints

This is a structured visual inspector for the existing homepage. It does not yet provide arbitrary drag-and-drop block creation, freeform column restructuring, font controls, colors, backgrounds, or a full visual canvas. Existing GSAP scenes, WebGL laptop, sticky project deck and section order are preserved.

Section padding and margins can affect pinned GSAP ScrollTrigger geometry. Adjust them in small increments and inspect the desktop, tablet and mobile preview before publishing.
