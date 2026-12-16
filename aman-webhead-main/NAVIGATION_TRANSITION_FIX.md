# Navigation transition fix

This patch changes cross-page navigation from Next.js client-side `<Link>` transitions to native browser anchors in the animated portfolio and content pages.

The homepage has GSAP ScrollTrigger pinning, Lenis smooth scrolling, and a 3D canvas. Those systems can temporarily reparent/manage DOM nodes. On a client-side App Router transition, React can attempt to remove a node that an animation/pinning cleanup has already moved, producing:

`Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.`

Native anchors perform a full document navigation for cross-page routes, which follows the same path as the manual refresh that currently succeeds. In-page section links remain as they are, so homepage section navigation and its smooth scrolling are unchanged.

Files changed:
- `app/page.tsx`
- `components/PublicContentPage.tsx`
- `components/StickyDeckSection.tsx`
- `app/work/[slug]/page.tsx`
- `app/services/[slug]/page.tsx`

No dependencies or data migrations are required.
