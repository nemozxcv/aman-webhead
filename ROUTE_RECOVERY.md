# AmanWebHead preview-route recovery

This patch restores two routes required by the visual editor:

- `app/admin/builder/page.tsx` — authenticated Website Builder page.
- `app/api/admin/preview/route.ts` — authenticated draft bundle endpoint.

The 404 logs showed both paths were not registered by the running Next.js dev server. The route files are included here, and the install steps below clear the stale `.next` route manifest/cache before restarting.

## Install

1. Stop the running Next.js process with `Ctrl+C` in the terminal that started it.
2. Extract this ZIP into the project root (the folder containing `package.json`).
3. In PowerShell, from the project root, run:

```powershell
# Confirm both route files exist
Test-Path .\app\admin\builder\page.tsx
Test-Path .\app\api\admin\preview\route.ts

# Remove only generated Next.js cache/route manifests
if (Test-Path .\.next) {
  Remove-Item .\.next -Recurse -Force
}

# Start exactly one dev server
npm run dev
```

4. Open the exact Local URL printed by Next.js.
5. Sign in again if redirected to `/admin/login`.
6. Test `/admin/builder`, then open the visual editor preview.

Do not delete `data`, `public/uploads`, `.env.local`, or `node_modules`.

## Expected behaviour

- `/admin/builder` should render the builder for a valid admin session; otherwise it redirects to the login page.
- `/api/admin/preview` should return HTTP 200 with the draft bundle for a valid admin session, or HTTP 401 with a clear message when not authenticated.
- The public visitor routes do not receive draft content through this endpoint.
