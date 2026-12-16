# Phase 15 — Email notifications and lead replies

## Included
- SMTP status page at `/admin/email`.
- Admin-only SMTP test email action at `POST /api/admin/email`.
- New inquiry notification after a lead is safely written to `data/leads.json`.
- Admin-only email reply from the selected lead in `/admin/leads`.
- Outgoing email subject/body, timestamp and SMTP Message-ID saved in each lead record.
- Legacy lead records are normalized with an empty `emails` array when read.
- SMTP credentials are read only from server environment variables and are never returned by the API or stored in the CMS content JSON.

## Environment variables
Add these to the project-root `.env.local` file:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM="AmanWebHead <your-email@gmail.com>"
SMTP_FROM_NAME=AmanWebHead
SMTP_NOTIFICATION_TO=your-inbox@gmail.com
SMTP_REPLY_TO=your-email@gmail.com
```

For a STARTTLS provider, use its documented host and port (commonly port `587`) and set `SMTP_SECURE=false`. Restart Next.js after changing `.env.local`.

For Gmail, use an App Password where available; do not use your normal account password. Copy the App Password without the visual spaces Gmail may insert. If a password contains `#` or whitespace, quote it in `.env.local`. Other providers may require a different authentication policy. The transport validates TLS certificates and does not offer an insecure certificate-bypass setting.

## Behavior
- The public inquiry is persisted before notification delivery is attempted.
- If notification email fails, the inquiry remains saved and the visitor still receives the successful submission response. The error is written to the server log with the lead ID; no SMTP credentials are logged.
- Admin replies are sent to the lead's submitted email address. Only successfully sent replies are added to the lead's `emails` history and contact timeline.
- The SMTP account's configured sender address is used as From; `SMTP_REPLY_TO` (or the sender address) is used as Reply-To.
- Test messages go to `SMTP_NOTIFICATION_TO`.

## Security and limitations
- SMTP settings and passwords are server-only environment variables. The admin UI reports connection configuration but never shows the password.
- Lead reply endpoint requires a valid signed admin session.
- Email transport uses Node's built-in TLS/Net APIs; no new npm dependency is required.
- Local JSON lead storage is suitable only for local/single-instance use. Use a persistent database/shared storage and a queue for production multi-instance/serverless deployment.
- Email is plain text. Attachments, inbound mail synchronization, and automatic threading/IMAP are not included.

## Installation
Extract the update-only ZIP into the project root and restart the existing Next.js server. No package installation or migration script is required.
