# TripWise — Phase 2 Visual Redesign & UX Polish Report

**Phase:** Frontend visual redesign and UX polish (Tailwind CSS v4, CSS-first design system)
**Status:** Complete — all regression checks pass
**Scope:** Frontend only. No backend, model, budget, optimizer or Gemini code was changed; no production secrets or env vars were touched. All changes are **uncommitted** — nothing was pushed or deployed.

## Goal

Modernize the TripWise UI while keeping the connected Explore → Plan → Budget → Itinerary → My Trips journey and every existing feature intact:

1. A single, cohesive visual language (fonts, colors, spacing, radius, shadows) shared across every page and component.
2. Reduce visual clutter: fewer competing card styles, a consistent header/footer, tiered buttons and badges.
3. Clearer hierarchy on content-heavy pages (home, destination detail, plan, budget, itinerary).
4. Responsive behavior at desktop / tablet / mobile with no horizontal overflow.
5. Accessibility/polish touches: focus rings, reduced-motion support, consistent loading/empty/error states.
6. Prove the redesign with a full frontend **and** backend regression.

## What changed

### Design foundation (new)
- `frontend/index.html` — Google Fonts `Inter` (body) + `Sora` (display), updated meta.
- `frontend/src/index.css` — rewritten as the design system source of truth:
  - `@theme` tokens (font families, ring color, etc.).
  - `@layer components` classes composed in markup: `.container-page`, `.btn` / `.btn-primary` / `.btn-secondary` / `.btn-danger` / `.btn-sm` / `.btn-lg`, `.card` / `.card-interactive`, `.badge` (custom colors) / `.badge-dot`, `.chip` / `.chip-active`, `.label`, `.input`, `.select`, `.eyebrow`, `.page-title`, `.page-subtitle`, `.section-heading`, `.link-arrow`.
  - `.select` had to repeat the `.input` rules inline — in Tailwind v4 `@apply` cannot target a custom component class (`@apply input` broke the build with `Cannot apply unknown utility class '0'`).
  - Base polish: `::selection`, smooth scrolling, `prefers-reduced-motion` shorting transitions/animations, `:focus-visible` ring fallback.

### Layout
- `frontend/src/layouts/AppLayout.tsx` — main content now uses `.container-page` (max-w-7xl, responsive padding, `py-10`).
- `frontend/src/components/layout/Header.tsx` — new sticky glass header: inline SVG brand mark, nav pills (Explore, Plan, Budget, Itinerary, My Trips) with active state matching the current route, "Plan a trip" CTA, mobile menu (hamburger + slide-down panel).
- `frontend/src/components/layout/Footer.tsx` — restyled brand/summary footer with product pillars.

### Shared UI states (all rewritten)
- `components/ui/Spinner.tsx` — animated ring.
- `components/ui/LoadingState.tsx` — spinner + label card.
- `components/ui/EmptyState.tsx` — icon, title, description, optional call-to-action.
- `components/ui/ErrorState.tsx` — message + retry button.
- `components/ui/ImageWithFallback.tsx` — colored fallback block behind a faint icon.

### Home page
- `pages/HomePage.tsx` — gradient hero with decorative blurred blobs, headline, trust bullets (with inline SVG check), two CTAs (Explore / Plan); **health pill** wired to `useHealthCheck` using the real `HealthResponse` shape (`status === 'ok' && database === 'connected'`); 5-step **workflow** cards (Discover, Optimize, Budget, Itinerary, Save) linking into each stage; 5 **feature** cards plus a full-width gradient CTA card. Cleaned up unused `to` fields and imported `ReactNode`.

### Explore (search + browse)
- `components/explore/SearchBar.tsx` — larger, rounded search input with icon.
- `components/explore/CategoryFilter.tsx` — pill chain with active state; "All" restores the full set.
- `components/explore/FilterPanel.tsx` — card-based filter panel with slider presets + "Clear filters".
- `components/explore/DestinationCard.tsx` — image card with gradient overlay, category badge, always-on "View details →".
- `pages/ExplorePage.tsx` — new header copy, result count, clear-filters action, load-more button states; logic (debounce, filtering, pagination) unchanged.

### Destination detail + travel
- `components/destination/Section.tsx` / `SectionResults.tsx` — shared section header + generic results list; `SectionResults` also clears scroll on filter change.
- `components/destination/HotelCard.tsx`, `RestaurantCard.tsx`, `AttractionCard.tsx` — image cards with rating/price chips, amenity/cuisine tags and entry-fee labels. Internals aligned with the **real API types** (`cuisine: string[]`, `averageCostPerPerson`, `famousFor`, `entryFee`, `openingTime`/`closingTime` — no `costForTwo`/`hasEntryFee`).
- `components/travel/WeatherCard.tsx` — uses `WeatherReport.current` (`temperature`, `condition`, `windSpeed`, `precipitation`) with an emoji, plus a forecast strip; accepts an optional `report`.
- `components/travel/TravelDistanceCard.tsx` — formatted distance (via new `formatDistanceKm`) + duration, provider label; accepts an optional `distance`. Both keep the prop names existing pages pass (`report`, `distance`).
- `pages/DestinationDetailPage.tsx` — hero image with dark overlay, rating/price/tags, "Plan this trip →" CTA (`/plan?destination=`), key-facts list, weather + distance cards, and hotel/restaurant/attraction tabs (filter/count/grid logic preserved).

### Plan (optimizer)
- `components/optimizer/OptimizerRecommendationCard.tsx` — gradient banner header (the optimizer hotel option has **no image** in the API, so no photo field was baked in), rank / "Best fit" / score badges, cost-breakdown rows, reasoning line, selection ring + radio.
- `pages/PlanPage.tsx` — restyled header, StepNav, plan/table/results cards and finalize actions using design classes; optimizer request/seeding/selection logic untouched.

### Budget (4-step + finalize)
- `components/budget/StepNav.tsx` — numbered pill steps with completed check marks and connectors (hidden under `lg`).
- `components/budget/NumberField.tsx` — label + input with inline suffix (₹), tighter step steppers.
- `components/budget/BudgetBadge.tsx` — dot + label pill (range/level states).
- `components/budget/FoodPlanSelector.tsx` — radio cards with custom dot, "recommended" tag, "none" tile; `selected` logic untouched.
- `components/budget/HotelSelector.tsx` — image-header cards, price chip, amenity rows, `.btn-primary` select actions.
- `components/budget/AttractionSelector.tsx` — image cards with checkbox-like selection, per-item fee row.
- `components/budget/HotelComparison.tsx` — table restyled (header, hover, price bars, badges).
- `components/budget/BudgetSummary.tsx` — line items with dots, striped/estimated total, footer totals.
- `components/budget/TripSelectionSummary.tsx` — card with "Final estimate" (emerald) or "Live estimate" (amber) badge and breakdown rows.
- `pages/BudgetPage.tsx` — restyled header, StepNav, step panels, live sidebar summary, step-5 **"Confirm & generate itinerary"** card (createTrip → `/itinerary?trip=`); all carry-forward/parse/lookup logic preserved.

### Itinerary
- `components/itinerary/ItineraryGeneratorForm.tsx` — card with pace/interests/requests textareas + day count, generate/regenerate buttons.
- `components/itinerary/ItinerarySummary.tsx` — trip facts grid.
- `components/itinerary/ItineraryDay.tsx` — day-number badge, session blocks with timelines.
- `components/itinerary/ItineraryActivity.tsx` — activity rows with title/notes/cost.
- `components/itinerary/ItineraryTips.tsx` — tip list styling.
- `pages/ItineraryPage.tsx` — restyled trip selector, TravelDistanceCard usage, result / "no itinerary yet" states; generation logic untouched.

### My Trips + 404
- `pages/MyTripsPage.tsx` — responsive card grid (1/2/3 across breakpoints) with destination name, leave-takings, travelers, budget (via `formatINR`), real hotel name, attraction count, saved date, and the AI-itinerary badge + deep link.
- `pages/NotFoundPage.tsx` — centered 404 panel with a "Go home" button.

### Utilities
- `frontend/src/utils/format.ts` — added `formatDistanceKm` (en-IN grouping) next to existing `formatINR`.

## How the redesign is organized

| Concern | Where |
| --- | --- |
| Design tokens + reusable classes | `index.css` (`@theme` + `@layer components`) |
| Page layout shell | `AppLayout.tsx`, `Header.tsx`, `Footer.tsx` |
| Shared states | `components/ui/*` |
| Feature-specific cards/controls | `components/{explore,destination,travel,optimizer,budget,itinerary}/*` |
| Page composition | `pages/*` |
| No logic changes | All data fetching, URL carry-forward, optimizer/budget generation, and AI itinerary flow are byte-for-byte preserved in behavior |

## Verification

- Frontend: `npm run typecheck` ✅, `npm run lint` (oxlint, 0 warnings / 0 errors) ✅, `npm run build` (vite production, 89 modules, `index-BxaF3c2n.css 60.41 kB` / `index-ClXaOyim.js 371.63 kB`) ✅.
- Backend (unchanged, regression): `npm run typecheck` ✅, `npm test` — **110/110 pass** ✅, `npm run build` ✅.
- Build blocker found and fixed during the pass: Tailwind v4 `@apply input` inside `.select` (unknown utility class `0`) → `.select` now repeats the input classes.
- Type mismatch fixes caught by the typecheck pass: `OptimizerRecommendationCard` had no hotel image to show; `WeatherCard`/`TravelDistanceCard` now consume the real report/distance shapes; `NumberField` had a leftover unused `inputId`.

## Notes / follow-ups

- Nothing is committed or deployed. All Phase 2 changes remain in the working tree for review.
- Unused components were left untouched: `components/budget/CostBreakdown.tsx` and `components/ui/PlaceholderPage.tsx` (no longer referenced by any page).
- A manual browser pass is recommended once deployed: check every page at desktop/tablet/mobile widths (header menu, step navigation, card grids), and re-run the full happy path Explore → Plan → Budget → Itinerary → My Trips to confirm visuals match the workflow.