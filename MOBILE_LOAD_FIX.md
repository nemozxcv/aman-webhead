# AmanWebHead — Mobile Load Fix

## What changed

1. Desktop-only laptop assets are now preloaded only when the browser matches the same desktop stage conditions used by the site: viewport width of at least 900px, hover support, a fine pointer, and no reduced-motion preference. Touch devices no longer download the laptop GLB and its two textures just because they open the homepage.
2. The homepage now selects a separate lightweight `StaticPreLoader` for touch, reduced-motion, narrow, and non-WebGL environments. This module does not import Three.js, React Three Fiber, or Drei. The original shader-based `PreLoader` remains available for the desktop 3D experience.
3. The mobile terminal messages now describe the mobile interface rather than claiming that the laptop model and desktop textures are being fetched.

## Files in this patch

- `app/layout.tsx`
- `app/page.tsx`
- `components/StaticPreLoader.tsx` (new)

## Preserved

- Desktop 3D laptop and the existing showreel screen.
- Existing homepage sections, navigation, project data, project images, animations, and CMS functionality.
- The original desktop shader preloader.

## Validation and limitation

The three changed TypeScript/TSX files passed TypeScript syntax transpilation, and the ZIP integrity was checked. A complete Next.js production build could not be run in this environment because the project dependencies are not installed here (`next` is unavailable). Run `npm run build` in the actual project before deploying.

The supplied Android screenshot shows a browser-level “This page couldn't load” screen, not an error rendered by the portfolio itself. It does not expose the underlying DNS, TLS, HTTP, or browser network error code. This patch removes unnecessary mobile downloads and a large mobile-only dependency cost, but the deployed site should be retested after redeployment. If the browser still shows the same browser-level error, inspect the Vercel deployment and capture the detailed browser error/network result; the screenshot alone cannot distinguish those causes.
