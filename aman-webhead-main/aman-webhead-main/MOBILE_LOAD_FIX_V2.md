# AmanWebHead — Mobile Load Fix v2

## Why this revision exists

The supplied captured production HTML still contained unconditional preload links for `hardware_laptop.glb`, `textures/bg.jpg`, and `textures/Mac Keyboard.jpg`. Those links did not include the media condition expected from the previous patch. This revision removes the links entirely; the desktop-only 3D scene can request its own assets only when its component actually mounts.

## Changes

1. Removed all three laptop model/texture preloads from `app/layout.tsx`. The desktop 3D component remains intact and retains its own model loading behavior.
2. Imported the small, Three.js-free `StaticPreLoader` directly from `app/page.tsx`; the desktop shader `PreLoader` remains dynamically loaded only for the desktop path.
3. Added a mobile fail-open CSS rule to hide the server-rendered `#preloader-mask` on narrow or coarse-pointer devices. This prevents that mask from covering the whole page if mobile hydration or preloader startup stalls. The normal static mobile preloader still mounts after the app detects the device.

## Preserved

- Desktop laptop, WebGL stage, showreel, and shader preloader.
- Mobile static preloader and DOM-only hero behavior.
- Project data/media, sections, CMS, editor preview, and navigation.

## Apply

Extract the ZIP into the V3 project root, run `npm run build`, then commit and push the four source files so Vercel creates a new production deployment. The patch is update-only.

## Important limitation

The Chrome screenshot shows a browser-level load error, which cannot be conclusively diagnosed from HTML alone. This patch addresses two verified app-side risks (unconditional desktop asset preloads and a mobile full-screen mask that can persist before hydration); it cannot repair DNS, TLS, Vercel routing, or a device/network connection failure.
