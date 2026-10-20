# TripWise — Phase 9 (Deployment): Readiness Report

Date: 2026-10-02 · STEP 1 of Phase 9 (audit + preparation). **Nothing deployed.**
Stack audited: React + Vite + Tailwind (frontend) · Node + Express + TS (backend) ·
MongoDB/Mongoose · Google Gemini (backend-only) · Open-Meteo + OSRM (external).

## 1. Changes made

Only one minimal, genuinely-necessary config fix; no business logic touched:

- Added `frontend/vercel.json` — SPA rewrite (`/(.*)` → `/index.html`, `cleanUrls`) so
  React Router pages work on **direct URL refresh** on a static host. Without this,
  hard-loading `/explore`, `/plan`, `/budget`, `/itinerary`, `/my-trips`,
  `/destination/:id` would 404 on Vercel/any static host.

Everything else already satisfied the requirements (CORS is env-driven, PORT/MONGODB_URI
come from env, start script exists, .gitignore is root-covering, secrets are absent).

## 2. Frontend production readiness — READY

- Backend URL: `src/utils/constants.ts` → `import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000'`.
  `VITE_API_BASE_URL` is fully supported and typed (`src/vite-env.d.ts`).
- Only `localhost` occurrence in `src` is that dev fallback; production builds must set
  `VITE_API_BASE_URL` (baked in at build time — verified: bundle contains exactly 1 baked
  occurrence of the configured value, no other host strings).
- Vite build (`tsc -b && vite build`) → `dist/` with hashed assets; JS ≈ 102 kB gzip.
- Routing: `BrowserRouter` with `/`, `/explore`, `/destination/:id`, `/plan`, `/budget`,
  `/itinerary`, `/my-trips`, `*` (not-found). SPA fallback now configured (item 1).

## 3. Backend production readiness — READY

- `PORT`: `env.port` via `process.env.PORT` (`src/config/env.ts`, fallback 5000).
  `app.listen(port)` binds all interfaces (host omitted) → works on Render/Heroku-style hosts.
- MongoDB: `MONGODB_URI` env → `mongoose.connect` with `serverSelectionTimeoutMS: 5000`;
  credentials are masked in logs (regex redaction in `config/database.ts`).
- Production start: `npm start` = `node dist/index.js` (build `tsc` → `dist/`, ESM). `npm test`
  and `npm run dev` unchanged.
- Health: `GET /api/health` → `{ status, database, message, uptime, timestamp }`; reports
  `degraded` (still 200) if Mongo is unreachable — suitable for platform health checks.
- Graceful startup: DB failure logs and continues degraded (documented behavior); graceful
  shutdown on `SIGINT`/`SIGTERM` with DB disconnect.
- Errors: central `errorHandler` maps Cast/Validation/JSON errors, hides internals on 500;
  unknown routes via `notFoundHandler`. Nothing sensitive leaks.

Note (optional, not applied): package.json has no `engines` field — add `"node": ">=20"`
if you want the platform to pin semantics; not a blocker.

## 4. Database readiness — READY (Atlas-compatible)

- Mongoose models use portable types (ObjectId, strings, numbers, dates) and standard
  indexes — no local-only features; compatible with MongoDB Atlas out of the box.
- Exact production variable: **`MONGODB_URI`** =
  `mongodb+srv://<dbUser>:<dbPassword>@<cluster>.mongodb.net/tripwise?retryWrites=true&w=majority`
  (create the DB user + cluster in Atlas, then paste the full string into the host env).
- 🚫 **`npm run seed` must NEVER be run against an existing production Atlas database.**
  `backend/src/seed.ts` starts with `deleteMany({})` on **trips, attractions, restaurants,
  hotels and destinations**, so it would permanently destroy every user trip, saved
  itinerary and optimizer result. Seeding is only for a brand-new, empty local/dev database.
- **Existing production data → image-only migration instead.**
  `node dist/scripts/migrate-images.js` is idempotent and `$set`s **only** the `image`
  field on destinations, hotels, restaurants and attractions: no deletes, no inserts,
  and trips/itineraries are never touched. Do not seed; migrate images only.
- No model/business-logic changes required.

## 5. CORS status — READY (already env-driven, fail-closed)

- `origin: env.corsOrigin` where `CORS_ORIGIN` is a comma-separated allow-list
  (`src/config/env.ts`). Dev default `http://localhost:5173`.
- **No `"*"` ever used.** If `CORS_ORIGIN` is unset/empty the middleware fails *closed*
  (browser origins blocked; header-less requests like platform health checks still pass).
- Production: set `CORS_ORIGIN=https://<your-frontend-domain>` (Vercel URL). No code change.

## 6. Environment variables required

### Backend (`backend/.env` → host env vars)

| Variable | Required? | Purpose | Secret? |
| --- | --- | --- | --- |
| `NODE_ENV` | required | `production` on the host | no |
| `PORT` | required (host injects; fallback 5000) | HTTP listen port | no |
| `CORS_ORIGIN` | required | Allowed frontend origin(s), comma-separated | no |
| `MONGODB_URI` | required | Atlas connection string | **yes** |
| `GEMINI_API_KEY` | required for AI | Google Gemini key (backend-only); without it `/api/itinerary/generate` answers 503 "not configured" | **yes** |
| `GEMINI_MODEL` | optional | Default `gemini-3.8-flash` | no |
| `GEMINI_BASE_URL` | optional | Default `https://generativelanguage.googleapis.com/v1beta` | no |
| `AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL`, `AI_TIMEOUT_MS` | optional | OpenAI-compatible fallback provider (leave unset if using Gemini) | no |
| `AI_API_KEY` | optional | Fallback provider key (leave unset) | **yes** |
| `EXTERNAL_API_TIMEOUT_MS` | optional | Default 8000 ms external-API timeout | no |
| `GEOCODING_BASE_URL`, `WEATHER_BASE_URL`, `ROUTING_BASE_URL` | optional | Free public providers by default (Open-Meteo, OSRM) | no |
| `ROUTING_API_KEY` | optional | Only for proxied/self-hosted routing; public OSRM needs none | **yes** |
| `LOCATION_CACHE_TTL_MS`, `WEATHER_CACHE_TTL_MS`, `DISTANCE_CACHE_TTL_MS` | optional | Server-side cache lifetimes | no |

### Frontend (`frontend/.env` → Vercel build env)

| Variable | Required? | Purpose | Secret? |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | required | Full URL of the deployed backend, e.g. `https://your-backend.onrender.com` (baked at build) | no (public endpoint; never a key) |

## 7. Security findings

- **Not a git repo yet.** Root `.gitignore` (at project root, applies repo-wide when the repo
  is created) ignores `node_modules/`, `dist/`, `.env`, `.env.local`, `.env.*.local`, `logs`,
  `*.tsbuildinfo`. `npm-shrinkwrap` absent; `package-lock.json` present in both apps.
- **Secret scan** across every non-ignored source/config file (patterns: Google `AIza…`,
  `sk-…`, `ghp_…`, `github_pat_…`, AWS `AKIA…`, private keys, `mongodb://user:pass@`):
  **0 hits.** Both `.env.example` files contain only blank placeholders / localhost defaults.
- **Gemini key backend-only:** read from env in `config/env.ts`, never sent to the client.
  Production bundle scan: **no** `GEMINI_API_KEY`, `AIza…`, `sk-…`, or `mongodb://` tokens.
  Logs redact AI keys and DB credentials (verified in the Phase 9 AI report: sanitized
  provider logs; `describeUri` masks credentials).
- **CORS fail-closed**, no wildcard; error middleware returns sanitized payloads.
- Recommended (optional) hardening — not applied to avoid scope creep: `helmet` headers,
  `engines` fields in package.json, disabling Express `X-Powered-By`.

## 8. Recommended hosting architecture (student project, free tiers)

```
[ Vercel (free) frontend ]  →  [ Render (free) backend ]  →  [ MongoDB Atlas M0 (free) ]
   React/Vite SPA               Node/Express API (dist/)      tripwise database
   build: npm run build         build: npm install+run build  seed: NEVER (see §4)
   env: VITE_API_BASE_URL       start: npm start
                                env: NODE_ENV, PORT, CORS_ORIGIN,
                                     MONGODB_URI, GEMINI_API_KEY, (+ optionals)
```

> 🚫 **`npm run seed` against production Atlas is destructive** — it deletes all trips,
> attractions, restaurants, hotels and destinations before re-inserting, wiping user data.
> Existing production content is updated only with the image-only migration
> (`node dist/scripts/migrate-images.js`), which changes `image` fields and nothing else.

- **MongoDB Atlas** — M0 shared cluster is free; create one DB user; connection string
  becomes `MONGODB_URI`.
- **Render** free web service for the backend: repo → runtime Node (≥20) → build
  `npm install && npm run build`, start `npm start`. Free tier sleeps after inactivity
  (first request per wake is slower — expected); health checks can keep it warm.
- **Vercel** free for the frontend: framework Vite, root `frontend`, build `npm run build`,
  output `dist`. `frontend/vercel.json` already handles SPA refreshes. Set
  `VITE_API_BASE_URL` and `CORS_ORIGIN` (frontend URL) on the backend.
- External APIs: Open-Meteo and public OSRM work from any host keylessly; server-side TTL
  caching mitigates OSRM public-server rate limits. Gemini uses the free-tier quota
  (see the AI report — quota currently exhausted, will reset).

## 9. Production test checklist (post-deployment)

- [ ] Frontend loads at the domain root; header/footer render
- [ ] `GET /api/health` → `200 {status:"ok", database:"connected"}`
- [ ] Mongo connected (health shows `connected`; Atlas URL reachable from Render)
- [ ] Explore: destination discovery, search, category filter, cards + images
- [ ] Destination page: hotels/restaurants/attractions sections load
- [ ] Budget flow: step wizard completes with a cost breakdown
- [ ] Optimizer: `/plan` produces a recommendation and saves
- [ ] Trip persistence: saved trip appears in `/my-trips` with destination name
- [ ] Weather card shows current + forecast (Open-Meteo from production)
- [ ] Location/distance shows geocoded origin and route distance (OSRM; falls back to haversine)
- [ ] Itinerary: `/itinerary?trip=<id>` deep-link renders summary, days, sessions, meals, notes
- [ ] Gemini AI: successful generation once quota resets (else friendly 502/"not configured")
- [ ] Direct URL refresh works on `/explore`, `/plan`, `/budget`, `/itinerary`, `/my-trips`, `/destination/:id`
- [ ] CORS: all frontend API calls succeed from the deployed origin; no console CORS errors
- [ ] Mobile responsiveness: key pages render cleanly at ~375 px width
- [ ] 404 page for truly unknown paths

## 10. Regression results

- Backend: typecheck ✓ · **tests 110/110 ✓** · `npm run build` ✓ (dist generated)
- Frontend: typecheck ✓ · lint **0 warnings / 0 errors** ✓ · `npm run build` ✓ (dist generated)
- Built-bundle secret scan: clean (no Gemini/OpenAI/GitHub/DB credential tokens).

## 11. Exact next deployment step

1. `git init` in `C:\Users\ADMIN\OneDrive\Documents\Default Project`, `git add -A`,
   then `git status` and confirm `backend/.env` and `frontend/.env` show **ignored**
   (`.gitignore` is already correct); commit.
2. Push to a private GitHub repo.
3. **STEP 2 of Phase 9** (approved separately): create the Atlas cluster, Render service,
   and Vercel project using the variables/report above — **do not do this until instructed.**

Nothing has been deployed or committed in this step.