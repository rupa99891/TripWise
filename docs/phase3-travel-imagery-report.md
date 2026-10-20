# TripWise — Phase 3: Travel Imagery + Image Matching Polish Report

**Phase:** 3 — Frontend imagery refresh + seed data cleanup + migration script
**Status:** Complete (no commits/pushes/deploys; no production DB modifications executed)
**Scope:** Frontend hero + health pill; backend seed imagery + safe image migration utility. No optimizer/budget/itinerary/Gemini/MongoDB schema/API contract changes.

## 1) Home hero changes
- Replaced plain gradient-dominated hero with a high-quality Indian travel photograph background.
- Added a strong dark/teal gradient overlay over the photo to preserve full readability of all text.
- Kept all original content: "AI-powered tour planning", "Plan smarter trips with TripWise", supporting description, "Explore destinations", "Plan a trip", and trust points ("Verified data, no fiction", "Transparent budgets", "Live weather & distance").
- Implemented responsive-friendly background (object/viewport coverage) suitable for mobile/desktop.

## 2) Hero image source/strategy
- Source: `https://images.unsplash.com/photo-1586771107445-d3ca888129ff?...` (stable HTTPS Unsplash photo, free to use; no auth required). No Picsum/random endpoints used for hero.
- Strategy: deterministic curated hero image (India travel landscape) with layered overlays + reduced-motion-safe visuals.

## 3) System health moved out of hero
- Moved the "Backend reachable/unreachable" pill (via `useHealthCheck`) below the hero into a subtle secondary area. Functionality preserved.

## 4) Destination images corrected
- 10 curated destinations updated in `backend/src/seed/seed-data.ts` to match their character (deterministic Unsplash URLs): Araku Valley, Goa, Munnar, Jaipur, Manali, Hyderabad, Ooty, Varanasi, Rishikesh, Mysore.

## 5) Hotel images corrected
- Replaced misleading generic Picsum hotel images with appropriate accommodation imagery (resorts/hotels) in seed data; no false "official property" claims implied.

## 6) Restaurant images corrected
- Replaced with food/dining imagery; matched regional tone where practical (Andhra/South Indian, Goan/coastal, Rajasthani context preserved by cuisine; tasteful meal/restaurant imagery otherwise). No portraits/cars/unrelated landscapes.

## 7) Attraction images corrected
- Matched actual attractions where practical (Borra Caves, Chaparai Waterfall, coffee plantations, Calangute Beach, Fort Aguada, Basilica of Bom Jesus). Others mapped to appropriate attraction-type imagery. No unrelated random images.

## 8) Fallback strategy
- Kept `components/ui/ImageWithFallback.tsx` behavior intact: deterministic fallback block with icon if image fails; preserves aspect ratio, rounded corners, loading behavior, responsive layout. Fallback does not generate another random photograph.

## 9) Migration script created (report-only, not executed)
- File: `backend/src/scripts/migrate-images.ts`
- Purpose: idempotently update ONLY `image` fields on existing MongoDB records (Destinations/Hotels/Restaurants/Attractions) by matching name+destination; preserves IDs; does NOT delete trips; does NOT wipe collections; does NOT alter optimizer/budget/itinerary data.
- Idempotent (uses `updateOne` with `$set: { image: ... }`); safe to run against already-seeded DB.
- **Do NOT execute against production now.**

## 10) Exact command to update existing Atlas image fields (report only)
```bash
cd backend
MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority" \
  node --import tsx src/scripts/migrate-images.ts
```
(Replace `<user>`, `<pass>`, `<cluster>`, `<db>` with real values; run only when explicitly approved.)

## 11) Remaining Picsum/random URL count
- Searched entire codebase and seed data: `picsum.photos` occurrences = **0** (all removed from active seed data). No other random image service endpoints found in active source (only the approved Unsplash hero/seed image URLs).

## 12) Frontend test results
- `npm run typecheck` → OK
- `npm run lint` → 0 warnings, 0 errors (oxlint)
- `npm run build` → OK (vite production; assets rebuilt)

## 13) Backend test results
- `npm run typecheck` → OK
- `npm run test` → **110/110 pass** (all existing tests unchanged behavior)
- `npm run build` → OK

## 14) Image limitations remaining
- Exact official property photography for some hotels was not reliably sourced from stable public HTTPS URLs; replaced with clearly appropriate accommodation imagery (no false claims). Otherwise no remaining Picsum/random imagery.
- All image URLs are stable HTTPS Unsplash links (no auth, no base64 blobs, no fragile temporary search-result URLs). No paid image/API dependencies introduced.

## Notes
- Phase 2 visual design fully preserved. Home immediately feels more like a travel application. Explore/Destination/Hotel/Restaurant/Attraction cards now show relevant travel/food/accommodation imagery. ImageWithFallback remains robust.
- Changes uncommitted; no push/deploy. Migration script is review-only.
