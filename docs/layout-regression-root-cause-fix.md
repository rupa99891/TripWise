# TripWise — Layout Regression: Root Cause & Fix Report

**Status:** Fixed and verified in a real browser (headless Edge geometry measurement).
**No commits, pushes, or deploys. No backend/API/image/DB/logic changes.**

## 1. Exact CSS/DOM root cause

Two compounding causes:

1. **`AppLayout.tsx` `<main>` lost its shared container.** Phase 2 rendered all routed
   content inside `<main className="container-page flex-1 py-8 sm:py-10">`. To make the
   Home hero full-bleed, that class was removed (`<main className="flex-1">`). Result:
   every routed page's root element lost `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`, so
   Explore/Plan/Budget/Itinerary/My Trips/404 grew to 100% width with x=0 headings and
   full-viewport filter panels — exactly the reported screenshot.

2. **A partial follow-up attempt patched individual pages** instead of the shared layout,
   which did not apply cleanly (leftover `.tmp` files), leaving the global container
   still missing.

## 2. The fix (scoped)

| File | Change |
| --- | --- |
| `frontend/src/layouts/AppLayout.tsx` | Restored the original Phase 2 shared container: `<main className="container-page flex-1 py-8 sm:py-10">`. All pages centered again — zero page-level patches. |
| `frontend/src/pages/HomePage.tsx` | Home **hero only** breaks out of the container with an isolated, scroll-safe full-bleed technique on the `<section>` element itself: `relative -mt-8 w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]` (the `-mt-8 sm:-mt-10` cancels `main`'s top padding so the hero sits flush under the navbar). Hero text stays in `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`, aligning with the navbar container. Home's other sections use plain Phase 2 containers (no duplicated inner max-width/padding). |
| `frontend/src/index.css` | `html { overflow-x: hidden }` so `w-screen` (100vw, which includes the scrollbar width) can never produce a horizontal scrollbar. |

No page-specific padding hacks: Explore/Destination/Plan/Budget/Itinerary/My Trips/404
were left untouched — they are centered purely by the restored shared container.

## 3. How the Home hero is isolated

The full-bleed lives entirely on the hero `<section>` in `HomePage.tsx`. Because it uses
viewport math (`w-screen` + `-ml-[50vw]` + relative `left: 50%`), it escapes the parent
container without the parent needing to change. Every other page has no breakout element,
so it inherits `container-page` normally.

## 4. Browser verification (headless Edge, real rendered DOM)

Measured `getBoundingClientRect()` on the built site (`vite preview`), desktop **1720×900**
and mobile **390×844**:

| Viewport | Check | Result |
| --- | --- | --- |
| 1720 | Home hero rect | `x=0, width=1720` — edge to edge, no gutters ✓ |
| 1720 | Hero top vs navbar | `y=65` (directly below 64px navbar + 1px border) ✓ |
| 1720 | Navbar container | `x=220…1500` (centered, 1280px) ✓ |
| 1720 | Hero text container | `x=220…1500` — **aligned with navbar** ✓ |
| 1720 | Home sections below hero | `x=252…1468` — centered, 252px balanced margins ✓ |
| 1720 | Home horizontal scroll | `scrollWidth = clientWidth = 1720` — none ✓ |
| 1720 | **Explore** heading + filter panel | `x=252`, panel `width=1216`, right margin `252` — **balanced both sides** ✓ |
| 1720 | `/plan` `/budget` `/itinerary` `/my-trips` `404` roots | all `x=252…1468` centered ✓, no overflow ✓ |
| 390 | Home hero | `x=0, width=390`, `scrollWidth=390` ✓ |
| 390 | Explore heading/panel | `x=16…374` (px-4 centered), no overflow ✓ |

## 5. Confirmation: all other pages match Phase 2

`container-page` (`max-w-7xl` = 1280px + responsive `px-4/sm:px-6/lg:px-8`, centered via
`mx-auto`) is again the single shared wrapper — byte-identical class list to Phase 2. No
page component files were modified by this fix.

## 6. Test results

- Frontend: `npm run typecheck` ✓ · `npm run lint` 0 warnings/0 errors ✓ · `npm run build` ✓
- Backend (untouched, regression): `npm run typecheck` ✓ · `npm run test` **110/110** ✓ · `npm run build` ✓
- Encoding scan across `frontend/src` + `backend/src`: CLEAN (no mojibake from earlier
  shell rewrites); leftover `.tmp` files removed.

## 7. Remaining limitations

- I cannot view screenshots directly (no image input); verification above is numeric
  geometry measurement from the live rendered DOM in headless Edge, which is stronger
  than eyeballing for margins/overflow.
- The `overflow-x: hidden` on `html` is a deliberate, documented trade-off to keep
  `100vw` from ever adding a horizontal scrollbar; it does not affect internal
  `overflow-x-auto` tables (they scroll within their own boxes).
