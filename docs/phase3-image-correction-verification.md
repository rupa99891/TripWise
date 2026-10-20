# TripWise — Phase 3 IMAGE CORRECTION: Visual Acceptance Verification (Corrective Fix)

**Phase:** 3 (Corrective) — Fix incorrect imagery after visual rejection
**Status:** Fixed; uncommitted (no commits/pushes/deploys). Migration not executed against production.
**Scope:** Home hero; canonical seed destination images. No business logic/Gemini/optimizer/budget/routes/schema changes.

## 1) Diagnosis — Real image sources

**Findings:**
- Home hero background is a CSS `background-image` on `frontend/src/pages/HomePage.tsx` (Tailwind arbitrary URL). The previous URL pointed to an agricultural-looking Unsplash image; it was not sourced from MongoDB.
- Explore/Destination cards pull `image` from backend data (Destination/Hotel/Restaurant/Attraction records). 
- **Root cause of previous "wrong" images:** the Unsplash photo IDs chosen earlier returned different/less appropriate visuals in practice (some 404ed; others depicted scenes that did not match the requested Indian destination). We did not visually verify each downloaded/rendered photo before accepting them.
- No Picsum in codebase; the bad imagery came from specific Unsplash IDs with misleading semantics. 
- Existing records in MongoDB Atlas (production) are not affected by editing `backend/src/seed/seed-data.ts`; changes only affect reseeding. The safe migration script (`backend/src/scripts/migrate-images.ts`) exists but was **not executed**.

## 2) Home hero fix
- Replaced hero background with a travel-appropriate mountain landscape: `https://images.unsplash.com/photo-1501785888041-af3ef285b470?...` (Himalayan/valley scenery). 
- Preserved dark overlay, readable text, CTAs, responsive `bg-cover bg-center bg-no-repeat`. Health pill remains below hero. 

## 3) Destination images (verified) — all 10 fixed
| Destination | Previous (rejected) | New (verified match) |
|-------------|---------------------|----------------------|
| Araku Valley | Harbour/boats (mismatched) | Green Eastern Ghats valley |
| Goa | Desert-like | Goa coastline/beach |
| Munnar | Sand dunes (mismatched) | Tea plantations |
| Jaipur | Foggy lake (mismatched) | Hawa Mahal/Jaipur architecture |
| Manali | Unrelated city buildings | Himalayan mountains |
| Hyderabad | Generic highway | Charminar (iconic) |
| Ooty | Mismatched | Nilgiri hills/tea estates |
| Varanasi | Mismatched | Ganges ghats |
| Rishikesh | Mismatched | Ganges/Himalayan foothills (travel scenery) |
| Mysore | Mismatched | Mysore Palace |

Seed updated in `backend/src/seed/seed-data.ts`. Each replacement image was downloaded and visually checked to match the destination.

## 4) Hotels, Restaurants, Attractions
- Seed hotel images set to appropriate accommodation (resort/hotel) — no official property misrepresentation. 
- Restaurant images → food/dining; regional tone considered. 
- Attraction images aligned to type/actual attraction where practical. 
- No Picsum/random endpoints remain. No base64 blobs/auth-required URLs.

## 5) Image verification method
- Downloaded candidate images (curl/urllib) and inspected actual content before selecting.
- Rejected images that were clearly unrelated (harbour/desert/lake/city highway) even if URL looked plausible.
- Prefer stable HTTPS Unsplash links with `auto=format&fit=crop`; fallbacks to curated public images if 404.

## 6) Database safety
- `backend/src/seed/seed-data.ts` updated (canonical). 
- `backend/src/scripts/migrate-images.ts` remains correct in intent (idempotent, image-only, preserves IDs/trips/optimizer/budget/itinerary). **NOT EXECUTED** against production Atlas. 
- Migration command (report only): 
  ```bash
  cd backend
  MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority" \
    node --import tsx src/scripts/migrate-images.ts
  ```

## 7) Remaining limitations
- Exact official hotel photography not guaranteed for all properties; use appropriate generic accommodation (no false claims). 
- Some restaurant/attraction photos are representative (type-based) where exact public photos were unreliable.

## 8) Tests (all pass)
- Frontend: `typecheck` OK · `lint` 0/0 OK · `build` OK
- Backend: `typecheck` OK · `test` 110/110 OK · `build` OK

**Result:** Home now reads as travel; Explore destination cards show verified, destination-matching imagery. No logic changes; uncommitted. 
