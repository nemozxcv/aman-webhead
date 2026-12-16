# AmanWebHead Project Autoplay Update

## Apply
Extract this update-only ZIP directly into the existing V3 project root:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

Stop the running Next.js development server with `Ctrl+C`, extract the ZIP into the project root, then start the server once with `npm run dev`.

## What changes
- Every published project now appears in the main Selected Work slider.
- The three projects marked Featured remain first; the remaining published projects follow in their existing project order.
- In the current project data this means all seven projects appear in the same slider, with the counter and thumbnail rail adapting to the full count.
- The former separate Additional systems list is hidden because those projects now appear in the main slider.
- The desktop sticky scroll runway and its crossfade holds are calculated from the number of available projects, rather than being hard-coded to three.

## Autoplay behavior
- Starts automatically when the desktop project stage enters view.
- Holds each project for approximately 5.6 seconds, then moves to the next project with a smooth 1.6-second Lenis transition.
- Plays through the full project list once, then stops on the final project. The control changes to **Replay**.
- The top-right **Pause / Play / Replay** control lets visitors control autoplay.
- Autoplay pauses while the visitor hovers the project stage, focuses its controls, scrolls or touches the stage, opens the media lightbox, switches tabs, or requests reduced motion.
- Manual thumbnail navigation remains available and resets the autoplay delay.
- Autoplay is disabled in the visual builder's `builder=1` preview so it does not move the page while editing.
- Mobile and reduced-motion layouts remain in their existing non-autoplay, vertical presentation.

## Files in this patch
- `components/StickyDeckSection.tsx`
- `app/globals.css`

No dependencies, migrations, environment variables, or setup scripts are required.
