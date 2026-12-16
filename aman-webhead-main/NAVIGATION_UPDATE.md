# AmanWebHead navigation update

This update replaces the homepage's old `Projects / Skills / About / Contact / More` navigation with the same five visible options used on the inner pages:

- Work — scrolls to `#projects` on the homepage.
- About — opens `/about`.
- Experience — opens `/experience`.
- Services — opens `/services`.
- Contact — scrolls to `#contact` on the homepage.

When the homepage is in authenticated preview mode, cross-page links preserve `?preview=1`, and same-page section hrefs preserve the preview query. The existing public-content pages already use this same five-item order, so their navigation is unchanged.

The mobile overlay uses the same five options in the same order. Resume remains a separate action.

## Installation

Extract this ZIP directly into the `amanwebhead-portfolio-v3` project root, overwriting `app/page.tsx`, then restart the Next.js development server once.
