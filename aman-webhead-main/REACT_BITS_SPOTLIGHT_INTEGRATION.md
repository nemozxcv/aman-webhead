# React Bits Spotlight Card — AmanWebHead integration

## Source and reference

- Component reference: https://reactbits.dev/components/spotlight-card
- Repository: https://github.com/DavidHDev/react-bits
- Repository license: MIT + Commons Clause. The official library permits personal and commercial use, but its components may not be sold, sublicensed, or redistributed as a component library.

## What was integrated

A lightweight AmanWebHead adaptation of the Spotlight Card interaction was added to the Services page's capability and service cards. A warm gold radial highlight follows a mouse pointer and softly illuminates the card edge. The effect uses pointer events and CSS custom properties; it does not add a package, canvas, WebGL context, animation ticker, or second scroll system.

The existing card content, links, typography, CMS data, and mobile layout remain in place. Touch devices do not run the pointer-following effect. Reduced-motion preferences disable the lift/transition.

## Files

- `components/ui/SpotlightCard.tsx`
- `components/ui/spotlight-card.module.css`
- `app/services/page.tsx`
- `components/public-content-pages.module.css`

## Validation

The source archive did not include `node_modules`, and network access was unavailable in the packaging environment. Therefore `npm run lint`, `npx tsc --noEmit`, `npm run build`, and browser/device testing were not run here. Run those checks locally after extracting the update.
