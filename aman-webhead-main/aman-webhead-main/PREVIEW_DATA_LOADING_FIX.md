# AmanWebHead draft preview data-loading fix

This is an update-only patch for the existing `amanwebhead-portfolio-v3` project.

## What was wrong

The homepage previously loaded draft projects, site content, and SEO settings through three independent requests. Each request silently fell back to public/default content when preview authentication or draft loading failed. The UI could therefore look like a successful preview while actually showing published/default content.

## What this patch changes

- Adds authenticated `GET /api/admin/preview`, which reads draft projects, profile/site content, and SEO settings as one bundle.
- Changes `/?preview=1` to use that single endpoint and apply the bundle together.
- Shows a visible error panel if the preview session is expired or draft data cannot be read. It explicitly says that the page underneath is published content, not a draft preview.
- Makes the older public preview APIs return HTTP 401 when `preview=1` is requested without an authenticated admin session instead of silently returning published content.
- Updates the visual editor iframe bridge to check the same authenticated preview endpoint and display any failure reason.

The patch does not overwrite `data/`, `.env.local`, uploads, leads, backups, or any user content.

## Install

Extract this ZIP directly into the project root:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

Then restart the existing development server once:

```powershell
npm run dev
```

Open the preview from the same browser profile and same host used for admin login:

`http://localhost:3000/?preview=1`

Use the port shown by Next.js if it is not 3000.

## Expected check using the supplied project data

The supplied V3 source snapshot contains different published and draft contact headings:

- Published: `Get In Touch`
- Draft: `Get In Touch Today!`

The authenticated preview should show `Get In Touch Today!` and the published site should continue to show `Get In Touch` until the draft is published.

If the preview cannot authenticate, it now displays a clear error panel rather than implying that old content is the preview.
