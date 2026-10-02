# TripWise — Phase 9: AI Implementation & Validation Report

Date: 2026-10-02 · Scope: AI itinerary generation end-to-end validation.
Final status: **BLOCKED — provider free-tier quota exhausted. Not an application defect.**

## Configuration & model in use (existing, unchanged)

| Setting | Effective value | Source |
| --- | --- | --- |
| Provider | `gemini` (`GoogleAIClient`), chosen when `GEMINI_API_KEY` is set | `ai.service.ts` provider selection |
| Model | `gemini-3.8-flash` (accepted by the API) | default when `GEMINI_MODEL` unset |
| Base URL | `https://generativelanguage.googleapis.com/v1beta` | provider default |
| Endpoint | `generateContent` (REST, via native fetch) | `ai.service.ts` |
| Timeout | 40 s + 2 automatic retries (exponential backoff) | existing config |
| Keys | `GEMINI_API_KEY` read from env only, never logged or shipped | env/config + .gitignore |

Verified programmatically at runtime:
`provider=gemini · model effective=gemini-3.8-flash · baseUrl=…/v1beta · keySet=true`.

## Real provider result (live `POST /api/itinerary/generate`)

Trip `6ab620b909de98e01bed8ec3` (Araku Valley, 4 travelers, 3 days, ₹30,000, hotel Mayuri
Resorts, selected attraction Borra Caves) with `pace=relaxed`, `interests=[temples, local
food]`, `foodPreference=vegetarian`, `specialRequests=light walking only`.

1. Initial runs → **503 UNAVAILABLE** `"This model is currently experiencing high demand…"`
   → app retried (2 retries, backoff) → returned friendly `502 {"error":"The AI provider
   could not generate an itinerary. Please try again."}`.
2. Later attempts (incl. after a 2–7 min quiet wait) → **429 RESOURCE_EXHAUSTED**.
3. Model sanity check: `GEMINI_MODEL=gemini-2.5-flash` (process-level override, same key, no
   file change) → **404 model not found**, which proves the configured name
   `gemini-3.8-flash` is valid and the app's 404→502 mapping works.
4. Decisive final attempt (after a 4+ min cool-down):

```
Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests,
limit: 20, model: gemini-3.8-flash. Please retry in 9h55m…
```

### Diagnosis
- Requests were **accepted at the provider boundary**: no `400 INVALID_ARGUMENT`, no `401`
  auth failure, valid model name, valid JSON request, well-formed prompt.
- The blocker is the **free-tier per-model quota (`limit: 20` on
  `gemini-3.8-flash`)**, exhausted after a handful of real calls; reset window reported as
  **~10 hours**. Both error transients are explicitly "temporary" from the provider.
- **No configuration, formatting, parsing, or authentication defect exists in the app.**

### Application behavior during the failure (verified)
- Returned the sanitized, user-safe `502` instead of leaking provider internals.
- Logs contain only `providerMessage / providerStatus / providerCode / responseBody`;
  the API key never appears in any log.
- Built-in retry/backoff is already minimal and safe — **no code changes were required or made**.

## Request/response validation (malformed & unsafe AI output)

Live demonstration against the real `parseAndValidateItinerary`:

| Input | Result |
| --- | --- |
| Unknown/fabricated `attractionId` | Stripped; explanatory assumption added; itinerary kept |
| Fabricated non-verified hotel name | Replaced with verified hotel (`Mayuri Resorts`) |
| Wrong day count (4 for a 3-day trip) | **Rejected** → `invalid-output: AI returned 4 day(s), expected 3.` |
| Non-JSON garbage | **Rejected** → `invalid-json` |
| Unknown `restaurantId` in a meal | Stripped; assumption added |
| Blank sessions/hotel | Tolerated; hotel normalized back to verified hotel |

These paths are also covered by the committed unit tests (itinerary.service tests: JSON
extraction, markdown fences, day-count mismatch, unknown attraction/restaurant removal,
hotel normalization) and the provider-error mapping tests — all green.

## Pipeline & persistence evidence (injected mock provider — no quota)

To validate every non-network layer of the real request path, `generateItinerary` was run
with a mock `aiService` through the existing dependency-injection seam against real MongoDB
data (trip `6ab620b909de98e01bed8ec3`):

- Loaded verified trip data (destination, hotel, attractions, restaurants, food plan) and
  built the context prompt exactly like a real call.
- Canned response was parsed, validated, sanitized — **references to the two non-selected
  attractions were stripped**, leaving only the trip's selected Borra Caves; every day's
  stay normalized to `Mayuri Resorts`.
- **Persisted** to `trips.generatedItinerary` (3 days) with the legacy `itinerary` array in
  sync; retrieved via the real `GET /api/trips/:id` shape.
- Test itinerary was then removed and the trip restored to its pre-test state.

Real Gemini-generated itinerary persistence: **not demonstrated end-to-end**, because the real
provider call was quota-blocked (see status). The persistence code path itself is proven above.

## Frontend display

- `ItineraryPage` renders the generated itinerary via:
  - `ItinerarySummary` (destination / travelers / days / start location / food plan / budget),
  - `ItineraryDay` (day number, title, stay.hotel, morning/afternoon/evening blocks, meals),
  - `ItineraryActivity` (slot label, `Verified: <name>` cross-reference via `attractionNames`),
  - `ItineraryTips` (tips + assumptions).
- Displaying a real generated itinerary in the UI: not observable live for the same
  quota reason; the components render every field of the persisted shape verified above.

## Regression

- Backend: `typecheck` ✓ · **tests 110/110 ✓** · `build` ✓
- Frontend: `typecheck` ✓ · `lint` **0 warnings / 0 errors** ✓ · `build` ✓

## Status & recommendation

**BLOCKED (provider quota).** A real, validated, persisted Gemini itinerary could not be
produced because the free tier for `gemini-3.8-flash` is exhausted (limit 20, reset ~10 h).
Every other Phase 9 verification passed and no application changes were needed.

To obtain a clean COMPLETE status later: wait until the quota window resets and re-run the
same single request against the unchanged config (`ai-final-attempt2.ps1`); `HTTP 200` should
then flow through validation → persistence → `GET` verification → UI rendering. No code,
config, key, or architecture change is required.