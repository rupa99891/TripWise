# TripWise — AI-Powered Smart Tour Plan Optimizer

A smart travel planning platform. Users enter their starting location, number of
travelers, total budget, number of days, and travel preferences, and TripWise helps
them discover destinations, review hotels/food/attractions, calculate a full trip
budget, optimize the plan, and generate a day-wise itinerary.

**Status: Phases 0-7 implemented.** Core travel planning (destinations, budget,
optimizer, trips, AI itineraries) plus external travel APIs for weather,
geocoding and routing are all in place and tested.

## Tech stack

| Layer     | Technology                                        |
| --------- | ------------------------------------------------- |
| Frontend  | React, Vite, TypeScript, Tailwind CSS, React Router |
| Backend   | Node.js, Express, TypeScript                      |
| Database  | MongoDB + Mongoose (via the Trip model)           |

## Project layout

```
TripWise/
├── frontend/          # React + Vite + TypeScript app
│   └── src/
│       ├── components/  # presentation components (layout/, ui/)
│       ├── layouts/     # app shell layouts
│       ├── pages/       # route-level pages
│       ├── hooks/       # shared hooks
│       ├── services/    # API/service modules (api client lives here)
│       ├── types/       # shared TypeScript types
│       └── utils/       # constants and helpers
├── backend/           # Express + TypeScript API
│   └── src/
│       ├── config/      # env/config loading
│       ├── controllers/ # thin HTTP handlers
│       ├── models/      # Mongoose models (reserved)
│       ├── routes/      # route definitions
│       ├── services/    # business logic
│       ├── middleware/  # Express middleware
│       ├── types/       # shared TypeScript types
│       └── utils/       # helpers
├── README.md
└── .gitignore
```

## Getting started

### Prerequisites

- Node.js >= 20
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # already created; keep secrets out of git
npm run dev            # starts on http://localhost:5000
```

Health check:

```
GET http://localhost:5000/api/health
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # already created; VITE_API_BASE_URL points at the backend
npm run dev            # starts on http://localhost:5173
```

Open http://localhost:5173.

## Available scripts

### Backend (`backend/`)

| Script        | Description                                      |
| ------------- | ------------------------------------------------ |
| `npm run dev` | Start dev server with auto-reload (`tsx watch`)  |
| `npm run build` | Compile TypeScript to `dist/`                  |
| `npm start`   | Run the compiled server (`node dist/index.js`)   |
| `npm run typecheck` | Type-check without emitting output            |
| `npm test`   | Run the unit test suites (tsx --test)         |

### Frontend (`frontend/`)

| Script              | Description                                     |
| ------------------- | ----------------------------------------------- |
| `npm run dev`       | Start Vite dev server                           |
| `npm run build`     | Type-check + production build                   |
| `npm run typecheck` | Type-check without emitting output              |
| `npm run lint`      | Lint with oxlint                                |
| `npm run preview`   | Preview the production build                    |

## Frontend routes (placeholder)

| Path               | Page                      |
| ------------------ | ------------------------- |
| `/`                | Home                      |
| `/explore`         | Explore destinations      |
| `/destination/:id` | Destination details       |
| `/plan`            | Plan a new trip           |
| `/budget`          | Trip budget               |
| `/itinerary`       | Generated itinerary       |
| `/my-trips`        | Saved trips               |

## Environment variables

### Backend (`backend/.env`)

| Variable                 | Default                                          | Purpose                                    |
| ------------------------ | ------------------------------------------------ | ------------------------------------------ |
| `NODE_ENV`               | `development`                                    | Runtime environment                        |
| `PORT`                   | `5000`                                           | HTTP port                                  |
| `CORS_ORIGIN`            | `http://localhost:5173`                          | Allowed frontend origin(s)                 |
| `MONGODB_URI`            | `mongodb://127.0.0.1:27017/tripwise`             | MongoDB connection string                  |
| `GEMINI_API_KEY`         | *(blank; provider inactive)*                     | Google Gemini key; when set, Gemini is used for AI itinerary generation |
| `GEMINI_MODEL`           | `gemini-3.8-flash`                               | Gemini model used for itineraries          |
| `GEMINI_BASE_URL`        | `https://generativelanguage.googleapis.com/v1beta` | Gemini generateContent endpoint base     |
| `AI_PROVIDER`            | *(blank; fallback provider)*                     | OpenAI-compatible provider selection       |
| `AI_MODEL`               | `gpt-4o-mini`                                    | OpenAI fallback model                      |
| `AI_API_KEY`             | *(blank; fallback inactive)*                     | OpenAI-compatible API key                  |
| `AI_BASE_URL`            | `https://api.openai.com/v1`                      | OpenAI-compatible `/chat/completions` base |
| `AI_TIMEOUT_MS`          | `40000`                                          | AI provider request timeout                |
| `EXTERNAL_API_TIMEOUT_MS` | `8000`                                          | External travel provider request timeout   |
| `LOCATION_CACHE_TTL_MS`  | `86400000` (24h)                                 | Geocoding result cache lifetime            |
| `WEATHER_CACHE_TTL_MS`   | `900000` (15min)                                 | Weather result cache lifetime              |
| `DISTANCE_CACHE_TTL_MS`  | `3600000` (1h)                                   | Routing result cache lifetime              |
| `GEOCODING_BASE_URL`     | `https://geocoding-api.open-meteo.com/v1`        | Location (geocoding) provider base URL     |
| `WEATHER_BASE_URL`       | `https://api.open-meteo.com/v1`                  | Weather provider base URL                  |
| `ROUTING_BASE_URL`       | `https://router.project-osrm.org`                | Routing provider base URL                  |
| `ROUTING_API_KEY`        | *(blank)*                                        | Optional token for a proxied routing endpoint |

AI and external travel providers are **fully optional** — TripWise starts and
every non-AI endpoint works with all of these left blank. API keys are never
logged; external provider failures are mapped to friendly errors.

### Frontend (`frontend/.env`)

| Variable              | Default                 | Purpose                          |
| --------------------- | ----------------------- | -------------------------------- |
| `VITE_API_BASE_URL`   | `http://localhost:5000` | Backend base URL                 |

## External travel APIs (Phase 7)

All three providers are **free and open; no API keys are required**.

| Provider                    | Used for            | Key required | Failure behavior                          |
| --------------------------- | ------------------- | ------------ | ----------------------------------------- |
| Open-Meteo Geocoding API    | `/api/location/search` | No          | 502 "provider unavailable"; empty results when nothing matches |
| [Open-Meteo](https://open-meteo.com/) forecast API | `/api/weather` | No | 502 "provider unavailable" |
| [OSRM](https://project-osrm.org/) public routing  | `/api/distance` | No          | Falls back to great-circle (haversine) distance |

- **Weather features work without any key** (Open-Meteo is keyless).
- **Geocoding** resolves a place name (or a saved destination id) to
  `name`, `country`, `latitude`, `longitude`, `timezone`.
- **Distance** returns distance km plus an estimated duration (OSRM driving
  route); when routing fails it degrades to straight-line distance so the
  endpoint never errors out.
- Results are cached **server-side with TTL** keys (`LOCATION_*`, `WEATHER_*`,
  `DISTANCE_*` above); repeated requests reuse the cached copy (`cached: true`).
- A disabled/misconfigured provider still returns 200 with a friendly message,
  never a crash.

### New endpoints

| Endpoint                            | Purpose                                             |
| ----------------------------------- | --------------------------------------------------- |
| `GET /api/weather?destination=<id-or-name>` | Current + up to 16-day forecast for a destination (id or place name); `latitude`/`longitude` and `days` also accepted |
| `GET /api/location/search?q=<place>&limit=` | Geocoded place matches (name, country, lat/lon, timezone) |
| `GET /api/distance?origin=..&destination=..` | Distance + estimated duration; `mode` (`driving`/`walking`/`cycling`) or coordinates also accepted |

Frontend integration is deliberately minimal: the destination detail page shows
a current-weather + forecast card, and the itinerary page shows the distance
from a trip's starting location — each with loading/empty/error states.

## Phase roadmap

- **Phase 0 (done):** project scaffold, folder structure, scripts, env config,
  health endpoint, CORS, React Router shell, Tailwind.
- **Phase 1 (done):** data models, MongoDB + Mongoose, destination/hotel/restaurant/attraction APIs.
- **Phase 2 (done):** budget calculation (`/api/budget`) and trip optimization (`/api/optimizer`).
- **Phase 3-5 (done):** saved trips, itinerary planning, verified-data planning rules.
- **Phase 6 (done):** AI itinerary generation with Google Gemini (OpenAI-compatible fallback), transient retries.
- **Phase 7 (done):** external travel APIs — weather, geocoding, distance/routing, server-side TTL caching, minimal frontend integration, mocked unit tests.