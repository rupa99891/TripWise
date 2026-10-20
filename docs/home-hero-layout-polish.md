# TripWise — Home Hero Layout Polish (Full-Bleed)

**Change:** Only Home hero layout. No other pages/images/APIs/business logic/database changes.
**Status:** Complete, uncommitted (no commits/pushes/deploys)

## Changes
- Full-bleed hero: removed rounded corners, border, shadow, outer card appearance; spans full browser width below navbar (`-mt-10` to sit tightly).
- Responsive heights: `min-h-[70vh]` (mobile), `sm:min-h-[75vh]` (tablet), `lg:min-h-[80vh]` (desktop) (70–80vh range). Uses content-aware centering with `justify-center`.
- Overlay preserved; text centered in max-width container matching navbar/sections: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Health indicator moved outside hero (below) — still functional, not in hero.
- Workflow/Features now have max-width containers with balanced spacing; "How it works" flows naturally after hero.
- `bg-cover bg-center bg-no-repeat` maintained for responsive cropping.

## Verification
- FE: typecheck OK, lint 0/0 OK, build OK.
