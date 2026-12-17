# AmanWebHead mobile load fix V3

This is a consolidated patch based on the latest `aman-webhead-main.zip` you supplied.

## Included changes

1. Removes the unconditional laptop GLB and texture preloads from `app/layout.tsx`.
2. Uses the directly imported, lightweight `StaticPreLoader` for coarse-pointer / reduced-motion / non-WebGL devices.
3. Adds the mobile fail-open CSS rule so the server-rendered preloader mask cannot remain as a full-screen blocker on narrow/coarse-pointer devices.
4. Replaces the root layout's direct `MemProbe` import with `MemProbeGate`. The diagnostic's React Three Fiber module is now fetched only when the URL includes `?memprobe`.
5. Keeps `MemProbe` available for diagnostics and leaves the desktop 3D stage / showreel code untouched.

## Apply

Extract this ZIP directly into the existing `amanwebhead-portfolio-v3` project root, allowing the five source files to overwrite their matching paths.

Then verify before building:

```powershell
Select-String -Path .\app\layout.tsx -Pattern "hardware_laptop|textures/bg.jpg|Mac Keyboard"
Select-String -Path .\app\page.tsx -Pattern "import StaticPreLoader"
Select-String -Path .\app\globals.css -Pattern "#preloader-mask" -Context 1,3
Select-String -Path .\app\layout.tsx -Pattern "MemProbeGate"
```

Expected: first command returns no matches; the other three find the relevant V3 code.

Build and deploy:

```powershell
npm run build
git add app/layout.tsx app/page.tsx app/globals.css components/StaticPreLoader.tsx components/MemProbeGate.tsx
git commit -m "Reduce mobile startup bundle and fail open"
git push
```

Confirm that Vercel deployed this commit to Production before testing on the phone. Use a hard refresh or a private tab for the first check.

## Validation limits

The edited TSX files passed TypeScript transpilation checks and the ZIP passed its integrity check. A full Next.js production build and an actual Android-device test were not available in this environment. This patch removes an avoidable global 3D dependency and applies the V2 mobile loader changes, but cannot by itself prove that no separate network / hydration error remains.
