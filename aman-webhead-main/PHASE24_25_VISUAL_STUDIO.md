# Phase 24–25 — AmanWebHead Visual Studio foundation

## What is included

- New authenticated local admin route: `/admin/visual-studio`.
- A versioned, validated JSON page-layout schema.
- A fixed widget registry: container, heading, text, image, button, divider, spacer, marquee, accordion, project grid, service grid and contact form.
- Nested containers and a page navigator/selector.
- Drag-and-drop widget insertion and top-level element reordering.
- Canvas selection and an inspector for content, links, image paths and styling.
- Desktop, tablet and mobile style overrides.
- A local draft API protected by the existing admin session.
- A dedicated draft file at `data/drafts/visual-studio.json`.
- Dashboard and existing website editor links to Visual Studio.

## Important scope boundary

This is the Phase 24–25 editor foundation, not the complete Elementor replacement. The canvas currently previews the Visual Studio schema itself. It does not yet replace or render the existing custom-coded public pages. Existing homepage, GSAP, Three.js, Lenis and other public page sections remain untouched.

The Project Grid, Service Grid and Contact Form widgets are labelled placeholders until Phase 27 connects them to the existing CMS data and form implementation.

Publishing, autosave, revisions, undo/redo and page-level public rendering are Phase 26 work and are intentionally not represented as completed here.

## Local usage

1. Sign in to the existing admin dashboard.
2. Open **Visual Studio** from the dashboard, or visit `/admin/visual-studio`.
3. Select About, Services, Experience or Contact.
4. Add widgets from the left panel, select elements on the canvas, and edit content/styles in the right inspector.
5. Use Desktop, Tablet and Mobile to set responsive overrides.
6. Click **Save Draft**. This stores the layout in `data/drafts/visual-studio.json` only.

## Validation and testing

The route and API use the existing admin cookie/session verifier. The API validates page IDs, slugs, widget types, maximum page/node counts, nesting depth, content lengths and allowed style keys. It rejects CSS values containing URL functions, expressions, JavaScript schemes and markup delimiters.

Run locally:

```powershell
npm ci
npx tsc --noEmit
npm run lint
npm run build
npm run dev
```

Then test `/admin/visual-studio` while signed in and verify that the JSON draft file is created under `data/drafts/`.
