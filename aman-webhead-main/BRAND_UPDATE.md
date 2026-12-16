# AmanWebHead primary logo + hero typography update

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## What it changes

- Replaces the existing sitewide logo asset at `public/assets/aman-nemo-monogram-logo.webp` with the supplied AMAN WEBHEAD spiderweb wordmark, converted to a transparent-background WebP.
- Also adds the same primary asset under the clearer filename `public/assets/amanwebhead-primary-logo.webp` for future use.
- Keeps the current five-link navigation and all existing page/component references intact. The homepage navigation pill now grows to fit the full logo, with responsive sizing for tablet and mobile.
- Loads Montserrat Bold 700 through `next/font/google` and applies it to the animated two-line hero heading. The heading text remains controlled by the existing Profile > Full name value; the current `AMAN WEBHEAD` content is not overwritten.
- Updates logo sizing on inner-page headers, case-study headers, footers, admin headers and the admin login screen.

No project records, CMS data, preview routes, draft/publish behavior, project slider, laptop showreel, or animation logic is changed.

## Installation

1. Stop the currently running Next.js process with `Ctrl+C` in its terminal.
2. Extract this ZIP directly into:

   `C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

3. From the project root, start the development server once:

   ```powershell
   npm run dev
   ```

4. Open the exact local URL printed by Next.js. Do not start a second dev server in another terminal.

No `npm install`, migration, or setup script is required.

## Notes

- The legacy logo filename is intentionally retained because the existing sitewide components already reference it. Replacing that asset updates every existing placement without overwriting component files or regressing navigation/preview changes.
- The old favicon and social preview image are left unchanged.
