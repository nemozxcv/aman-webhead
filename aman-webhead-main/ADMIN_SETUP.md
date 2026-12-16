# AmanWebHead Admin — first-time setup

The admin dashboard is available at `/admin`. It is protected by an HTTP-only signed session cookie. No database is used in this phase.

## 1. Create admin credentials

From the project root, run this PowerShell helper:

```powershell
.\scripts\setup-admin.ps1
```

It prompts for an admin username and a password (minimum 12 characters), encodes the password for safe `.env.local` parsing, generates a random session secret, and creates or updates `.env.local`. Base64 is only an encoding, not encryption; keep the file private. Existing unrelated environment variables in that file are preserved. The password is not printed in the terminal.

`.env.local` is excluded by the existing `.gitignore`. Do not share or commit it.

## 2. Restart the development server

Environment variables are read when Next.js starts. Stop the current server with `Ctrl+C`, then run:

```powershell
npm run dev
```

Visit `http://localhost:3000/admin` (use the port printed by Next.js if 3000 is busy) and sign in with the configured credentials.

## 3. Project storage

The first admin read creates `data/projects.json` from the existing portfolio project data. Project edits are saved to this file. Back it up together with the project source.

The cinematic featured project deck intentionally uses exactly three featured projects. The editor enforces that constraint so its existing three-chapter GSAP/ScrollTrigger timeline remains intact. Other projects can be added, reordered, unpublished, edited or removed.

Project image paths must point to local files inside `/public/assets/` or `/public/uploads/`. Media upload controls are planned for a later phase; in this phase, copy image files into the relevant public folder and enter their public path in the project editor.

## Storage limitation

This phase uses local filesystem JSON storage. It is suitable for local development and a traditional Node.js server with writable persistent disk. It is not durable on ephemeral/serverless deployments; use persistent storage before relying on admin edits in such a deployment.
