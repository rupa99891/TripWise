# TripWise — Final image-matching fix

## 1. Root cause

Explore cards and Destination Detail pages showed unrelated images for two stacked reasons:

1. **The database still served the original placeholder URLs.** `GET /api/destinations` returned
   `https://picsum.photos/seed/<name>/600/400` for all 10 destinations. The seed file had been
   "corrected" earlier, but the database was never actually updated. The migration that was supposed
   to do it, `backend/src/scripts/migrate-images.ts`, **never executed**: its entry guard was
   ```
   if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`)
   ```
   On Windows this never matches — `import.meta.url` percent-encodes the space in
   `Default Project` (`%20`) and uses `file:///…`, while `process.argv[1]` has a literal space and
   `file://…`. The module body was therefore silently skipped every time it was launched.

2. **The "corrected" images were themselves broken.** An earlier automated pass produced
   Wikimedia URLs by string-replacing the thumbnail width (e.g. `330px` → `1000px`) — a size the
   Wikimedia thumbnail service rejects with HTTP 400 — and mixed in hand-typed Commons filenames
   that do not exist. Result: of the 99 distinct URLs in the seed, **63 did not load** (400/404).
   It also collapsed 99 of 117 entries onto a single generic beach photo in an even earlier pass.

## 2. Fix

1. **`backend/src/scripts/migrate-images.ts`** — replaced the broken guard with
   `pathToFileURL(process.argv[1]).href` so the script actually runs on Windows.
2. **Regenerated every image URL** (`scripts/build-image-map.mjs`) from authoritative sources:
   - destinations + attractions → Wikipedia `action=query&prop=pageimages` (article thumbnail);
   - hotels + restaurants → Wikimedia Commons category members (`Resorts in India`, `Hotels in
     India`, `Hotel rooms`; `Dosa`, `Biryani`, `Indian cuisine`, `Indian restaurants`, `Thali`).
   Every candidate URL was **HTTP-verified (200) before being recorded**; anything that failed was
   replaced by the destination's verified image.
3. **Wrote the verified URLs back into `backend/src/seed/seed-data.ts`**
   (`scripts/apply-image-map.mjs`, image fields only) and ran the migration against the local DB.

## 3. Before / after (destinations)

| Destination | Before (DB) | After (DB) |
| --- | --- | --- |
| Araku Valley | `https://picsum.photos/seed/araku/600/400` | `…/commons/b/b0/Araku-valley.jpg` |
| Goa | `https://picsum.photos/seed/goa/600/400` | `…/thumb/f/fc/BeachFun.jpg/1280px-BeachFun.jpg` |
| Munnar | `https://picsum.photos/seed/munnar/600/400` | `…/thumb/b/b9/Munnar_Overview.jpg/1280px…` |
| Jaipur | `https://picsum.photos/seed/jaipur/600/400` | `…/thumb/4/41/East_facade_Hawa_Mahal_Jaipur…` |
| Manali | `https://picsum.photos/seed/manali/600/400` | `…/thumb/0/03/Manali_City.jpg/1280px…` |
| Hyderabad | `https://picsum.photos/seed/hyderabad/600/400` | `…/thumb/5/57/Aerial_view_of_Durgam_cheruvu…` |
| Ooty | `https://picsum.photos/seed/ooty/600/400` | `…/thumb/d/db/Ooty_lake.jpg/1280px…` |
| Varanasi | `https://picsum.photos/seed/varanasi/600/400` | `…/thumb/0/0e/Varanasi,_India,_Ghats…` |
| Rishikesh | `https://picsum.photos/seed/rishikesh/600/400` | `…/thumb/7/74/Trayambakeshwar_Temple_VK.jpg…` |
| Mysore | `https://picsum.photos/seed/mysore/600/400` | `…/commons/5/56/Mysuru_Montage.jpg` |

All 31 hotels, 30 restaurants and 46 attractions were also replaced (full list + credits in
`docs/image-attributions.md`).

## 4. Actual verification performed

- **Database**: all **117/117** image URLs fetched from MongoDB returned **HTTP 200**.
- **Live API**: `GET http://localhost:5000/api/destinations` returns the new, topic-correct URLs
  (Araku valley, Goa beach, Munnar overview, Hawa Mahal, Manali city, Hyderabad skyline, Ooty lake,
  Varanasi ghats, Rishikesh temple, Mysore montage).
- **Real browser (headless Edge, DOM render)** — loaded the built frontend against the local API:
  - `/explore` — **8 images, 8 loaded, 0 broken**;
  - `/destination/<Araku Valley>` — **11 images, 11 loaded, 0 broken** (destination, hotels,
    restaurants and attractions all decoded, `naturalWidth > 0`).
- **Caveat**: the automated checks verify that each URL loads and decodes and that it is a real
  Wikimedia topic image; the tooling cannot "look" at pixels, so this is URL/HTTP/DOM verification
  rather than human visual inspection.

## 5. Database used for testing

- **Isolated local MongoDB**: `mongodb://127.0.0.1:27017/tripwise` (a local `mongod`).
- The backend `.env` `MONGODB_URI` resolves to this local instance — **not** MongoDB Atlas. No
  production/Atlas data was read or written.
- The frontend `.env` uses `VITE_API_BASE_URL=http://localhost:5000`, i.e. the local backend — it
  does not talk to the production Render deployment, so no DB update could reach production.

## 6. Migration safety

- `migrate-images.ts` matches destinations by `name`, and hotels/restaurants/attractions by
  `{ destination, name }`, then applies **`{ $set: { image } }` only**.
- It **never deletes** documents and **never touches** trips, the optimizer/budget/itinerary, users
  or any non-image field. Running it repeatedly is idempotent.
- It was executed **only** against the local database above.

## 7. Tests / checks run

| Check | Result |
| --- | --- |
| Backend `typecheck` (`tsc --noEmit`) | pass |
| Backend `test` (`tsx --test`) | **110 pass / 0 fail** |
| Backend `build` (`tsc`) | pass |
| Frontend `typecheck` (`tsc -b`) | pass |
| Frontend `lint` (`oxlint`) | **0 warnings / 0 errors** |
| Frontend `build` (`tsc -b && vite build`) | pass |
| DB image liveness (117 URLs) | **117/117 → HTTP 200** |
| Browser render: Explore | **8/8 loaded, 0 broken** |
| Browser render: Destination detail | **11/11 loaded, 0 broken** |

## 8. Notes

- No commit, push or deploy was performed. No UI layout or styling was changed.
- `backend/.env` had been left renamed away during earlier migration attempts; it has been restored
  from `.env.example` (local dev values: `PORT=5000`, `CORS_ORIGIN=http://localhost:5173`,
  `MONGODB_URI=mongodb://127.0.0.1:27017/tripwise`).
- Helper scripts added under `scripts/`: `build-image-map.mjs`, `apply-image-map.mjs`,
  `gen-attributions.mjs`.
