# AmanWebHead — Mobile Stability Fix V4

## Why this revision exists

The reported behavior is route-specific: the homepage briefly paints, then the Android browser replaces it with a page-load error, while `/about`, `/experience`, and `/services` work. Desktop and desktop Chrome's mobile viewport emulation also render the homepage. The source shows a mobile-specific handoff after the static preloader: it marks `data-motion-ready="true"`, starts touch ScrollTriggers, and re-enables a 300svh sticky hero runway. This revision makes coarse-pointer homepage visits use the existing natural-flow fail-open mode instead of activating that scroll choreography.

## Changes

- On coarse-pointer devices, preloader completion dispatches the existing `MOTION_FAILED_EVENT`. The established fail-open handler sets `data-motion-ready="failed"`, clears animation state, kills active ScrollTriggers, and lets all homepage content remain in natural document flow.
- Desktop fine-pointer devices retain the existing motion-ready handoff and GSAP/ScrollTrigger choreography.
- `SmoothScroll` now leaves native scrolling in place when `(pointer: fine)` does not match. Lenis + GSAP ticker integration remains enabled on fine-pointer desktops.
- Keeps the V3 `MemProbeGate` root integration so React Three Fiber diagnostics are not loaded on normal page views.

## Expected result

On phones, the homepage remains fully readable and scrollable as a natural-flow page. The desktop 3D laptop, showreel, desktop pinned story, project slider, CMS, case-study data and all existing content remain unchanged. Mobile scroll-driven transitions are intentionally disabled as a stability fallback.

## Validation

- Patch generated from the uploaded `aman-webhead-main.zip` and layered with the V3 `MemProbeGate` change.
- TypeScript/TSX syntax validation is performed separately before release.
- A complete production build and a physical Android Chrome test are not available in this environment. The patch should be applied, built, deployed, and then tested on the actual phone.
