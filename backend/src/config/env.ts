import dotenv from 'dotenv'

dotenv.config()

function parsePort(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function parseCorsOrigins(raw: string | undefined): string | string[] {
  const origins = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  return origins.length === 1 ? origins[0] : origins
}

function parseIntWithFallback(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

/** Validated environment variables with sensible local-dev defaults. */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsePort(process.env.PORT, 5000),
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  mongodbUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/tripwise',
  // AI providers are fully optional: when unset the itinerary endpoint answers
  // with a clear "not configured" error and the rest of TripWise keeps running.
  aiProvider: (process.env.AI_PROVIDER ?? '').trim(),
  aiModel: (process.env.AI_MODEL ?? '').trim() || 'gpt-4o-mini',
  aiApiKey: (process.env.AI_API_KEY ?? '').trim(),
  aiBaseUrl: (process.env.AI_BASE_URL ?? '').trim() || 'https://api.openai.com/v1',
  aiTimeoutMs: parseIntWithFallback(process.env.AI_TIMEOUT_MS, 40000),
  // Google Gemini. When GEMINI_API_KEY is set it becomes the active provider
  // and OpenAI stays available as the fallback provider option.
  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? '').trim() || 'gemini-3.8-flash',
  geminiBaseUrl:
    (process.env.GEMINI_BASE_URL ?? '').trim() ||
    'https://generativelanguage.googleapis.com/v1beta',
  // Phase 7 external travel providers. Open-Meteo (geocoding + weather) and the
  // public OSRM routing server are free and need no API key; the optional keys
  // below only apply to self-hosted/proxied provider endpoints.
  // Every provider request is aborted after externalApiTimeoutMs.
  externalApiTimeoutMs: parseIntWithFallback(process.env.EXTERNAL_API_TIMEOUT_MS, 8000),
  // Cached server-side so repeated destination/route lookups stay fast.
  locationCacheTtlMs: parseIntWithFallback(process.env.LOCATION_CACHE_TTL_MS, 86_400_000),
  weatherCacheTtlMs: parseIntWithFallback(process.env.WEATHER_CACHE_TTL_MS, 900_000),
  distanceCacheTtlMs: parseIntWithFallback(process.env.DISTANCE_CACHE_TTL_MS, 3_600_000),
  // Provider base URLs (all free/open by default).
  geocodingBaseUrl:
    (process.env.GEOCODING_BASE_URL ?? '').trim() || 'https://geocoding-api.open-meteo.com/v1',
  weatherBaseUrl: (process.env.WEATHER_BASE_URL ?? '').trim() || 'https://api.open-meteo.com/v1',
  routingBaseUrl:
    (process.env.ROUTING_BASE_URL ?? '').trim() || 'https://router.project-osrm.org',
  // Optional bearer token for a proxied routing endpoint (public OSRM needs none).
  routingApiKey: (process.env.ROUTING_API_KEY ?? '').trim(),
} as const