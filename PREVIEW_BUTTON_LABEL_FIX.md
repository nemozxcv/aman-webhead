# AmanWebHead preview button-label fix

## What this fixes

`HoverScrambleText` initialized its internal display state from the first `text` prop and never synchronized that state when the parent later supplied CMS draft content. The homepage initially renders bundled defaults, then replaces them with authenticated preview data. As a result, headings driven directly by props updated, while hover-scramble button labels could remain stuck on their original default text.

This patch updates the component's internal display text whenever the `text` prop changes and cancels any in-flight scramble animation. It affects all instances of `HoverScrambleText`, not only the Contact email button.

## Installation

Extract this ZIP directly into the root of:

`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

It replaces:

`components/ui/HoverScrambleText.tsx`

No dependencies, migrations, environment changes, or setup scripts are required.

## Restart the correct Next.js process

Do not start a second `npm run dev` while the existing server still owns port 3000. Stop the old process, confirm port 3000 is free, then start Next.js once. See the installation instructions in the accompanying ChatGPT response.
