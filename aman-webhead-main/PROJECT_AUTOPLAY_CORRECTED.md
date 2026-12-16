# Featured Project Slider Autoplay — Corrected

This patch preserves the original project presentation:

- Exactly three featured projects remain in the cinematic slider and thumbnail rail.
- All remaining projects stay in the existing **Additional systems** list below the slider.
- The thumbnail rail continues to select among those same three featured projects.
- Autoplay advances the existing three-slide deck using the existing Lenis + ScrollTrigger transition, so it remains visually consistent with manual navigation.
- Autoplay waits 5.6 seconds between featured projects and stops on the third slide with a Replay control.
- Visitors can pause, resume, or replay. It pauses while the user hovers/focuses the deck, manually scrolls, interacts with thumbnails, opens the media viewer, or switches tabs.
- It does not autoplay on reduced-motion preferences, mobile/natural-flow layouts, or in the visual builder preview.

## Install

Extract the ZIP directly into the root of `amanwebhead-portfolio-v3`, overwriting the two included files:

- `components/StickyDeckSection.tsx`
- `app/globals.css`

This component is restored from the source review before the previous all-seven-project autoplay change, then augmented only with the three-featured-slide autoplay behavior. The sitewide logo CSS baseline is retained.
