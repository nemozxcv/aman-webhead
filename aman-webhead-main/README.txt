AMANWEBHEAD — MOBILE SCROLL PERMANENT FIX

Root cause:
components/StaticPreLoader.tsx locked document.documentElement.style.overflow to hidden.
The loader later called setMounted(false), which only hid its rendered DOM. The React
component stayed mounted, so its useEffect cleanup did not run and the root scroll lock
was never released on touch devices.

Fix:
Replace components/StaticPreLoader.tsx in your project with the file in this ZIP.
The scroll lock is now released when the loader completes (after its 460ms fade, or
immediately for reduced-motion users), and the cleanup remains as a safe fallback.
Release is idempotent, so the lock is not restored twice.

Apply:
1. Stop the Next.js dev server with Ctrl+C.
2. Extract this ZIP.
3. Copy the included components/StaticPreLoader.tsx into your project, replacing the
   existing file at the same path.
4. Start the app again with npm run dev.
5. Test on a real phone as well as Chrome device emulation.

No changes are made to app/page.tsx, app/globals.css, SmoothScroll, GSAP, or Lenis
configuration. This patch targets the confirmed root-level scroll lock only.
