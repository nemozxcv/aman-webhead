# Phase 14 — Contact & Lead Management

## Public inquiry form
- Adds a project inquiry CTA to the existing contact section. The form opens in an accessible modal so the cinematic contact section's layout and scroll choreography are not expanded by default.
- Collects name, email, optional phone/company, requested service, approximate budget and a project brief.
- Includes server-side validation, a hidden honeypot and a simple in-process submission rate limit.
- Successful submissions are stored locally and show an on-page confirmation.

## Private lead inbox
- Admin route: `/admin/leads`.
- Protected API: `GET` and `PATCH /api/admin/leads`.
- Review contact details and project brief; update status and internal notes; inspect submission/status/note history; export the current filtered view as CSV.
- Statuses: New, Contacted, Qualified, Won, Lost and Archived.
- Lead APIs require the existing signed admin session. No public read endpoint is provided.

## Storage and privacy
- Lead records are stored in `data/leads.json` using atomic local-file writes.
- `data/leads.json` is excluded from Git because it contains personal information.
- Lead records are intentionally separate from content draft/publish and content restore snapshots. Back up `data/leads.json` separately and restrict access to the project folder.
- This local JSON setup does not send email notifications and is intended for local/single-instance hosting. Before deploying to serverless or multiple instances, move leads to persistent database storage and use a shared rate limiter.

## Installation
Extract the update ZIP directly into the existing `amanwebhead-portfolio-v3` project root. No package installation or setup script is required. Restart the Next.js development server.

## URLs
- Public inquiry form: homepage Contact section → Start a project inquiry
- Admin inbox: `/admin/leads`
