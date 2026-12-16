# AmanWebHead Laptop Screen Project Showreel

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## Included files

- `components/InteractiveModel.tsx` — renders the showreel through the existing Three.js laptop-screen `CanvasTexture`.
- `public/assets/amanwebhead-project-showreel.mp4` — self-hosted, muted H.264 showcase video built from the five supplied WebP visuals.

## Showreel behavior

- Order: Luxelume → House of Ricky Tasha festive storefront → Four Sigmatic → Fort Rampura → BlisseAllure.
- 1536 × 986, 30 fps, 18.9 seconds, no audio.
- 0.9-second crossfades between every visual, including the loop back to the first visual.
- The old spinning-dots phase is replaced by the showreel. It fades in as the laptop screen opens.
- Video updates are sampled at 24 fps for a lighter screen-texture upload workload.
- Playback pauses when the laptop screen is out of its hero sequence, when the browser tab is hidden, and for reduced-motion preference.
- If MP4 decoding fails, the existing hero bitmap remains as a fallback.
- No new npm dependencies are required.

## Installation

Stop the running Next.js dev server with `Ctrl+C`, extract this ZIP directly into the project root, then run `npm run dev` once.

The patch does not replace the laptop GLB, camera/scroll choreography, hero layout, navigation, or project slider.
