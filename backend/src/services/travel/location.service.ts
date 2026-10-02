import { Types } from 'mongoose'
import { env } from '../../config/env.js'
import { DestinationModel } from '../../models/index.js'
import { HttpError } from '../../utils/http-error.js'
import { fetchJson } from './external-client.js'
import { runProvider } from './helpers.js'
import { normalizeGeocoding } from './normalizers.js'
import { createMemoryCache, type Cache } from './cache.js'
import type {
  DestinationLookup,
  GeocodingProvider,
  GeoLocation,
  LocationSearchResult,
  LocationService,
} from './types.js'

const DEFAULT_LIMIT = 5
const MAX_LIMIT = 20

export function createOpenMeteoGeocodingProvider(deps: {
  baseUrl?: string
  timeoutMs?: number
  apiKey?: string
} = {}): GeocodingProvider {
  const baseUrl = (deps.baseUrl ?? env.geocodingBaseUrl).replace(/\/+$/, '')

  return {
    name: 'open-meteo',
    async search(query, limit) {
      const url =
        `${baseUrl}/search` +
        `?name=${encodeURIComponent(query)}` +
        `&count=${encodeURIComponent(String(limit))}` +
        `&language=en&format=json`
      const raw = await fetchJson(url, {
        timeoutMs: deps.timeoutMs ?? env.externalApiTimeoutMs,
        apiKey: deps.apiKey,
      })
      return normalizeGeocoding(raw)
    },
  }
}

async function lookupDestinationFromDatabase(id: string): Promise<{
  name: string
  latitude: number
  longitude: number
} | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null
  }
  const destination = await DestinationModel.findById(id)
  if (!destination) {
    return null
  }
  return { name: destination.name, latitude: destination.latitude, longitude: destination.longitude }
}

export function createLocationService(deps: {
  provider?: GeocodingProvider
  cache?: Cache<GeoLocation[]>
  lookupDestination?: DestinationLookup
} = {}): LocationService {
  const provider = deps.provider ?? createOpenMeteoGeocodingProvider()
  const cache = deps.cache ?? createMemoryCache<GeoLocation[]>({ defaultTtlMs: env.locationCacheTtlMs })
  const lookupDestination = deps.lookupDestination ?? lookupDestinationFromDatabase

  async function search(query: string, limit = DEFAULT_LIMIT): Promise<LocationSearchResult> {
    const trimmed = query.trim()
    if (trimmed === '') {
      throw new HttpError(400, 'A search query "q" is required.')
    }
    const count = Math.min(Math.max(Math.trunc(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT)

    const cacheKey = `location:${trimmed}:${count}`
    const cached = cache.get(cacheKey)
    if (cached) {
      return { results: cached, provider: provider.name, cached: true }
    }

    const results = await runProvider(provider.name, () => provider.search(trimmed, count))
    cache.set(cacheKey, results)
    return { results, provider: provider.name, cached: false }
  }

  return {
    async search(query, limit) {
      return search(query, limit)
    },
    async resolve(value) {
      const trimmed = typeof value === 'string' ? value.trim() : ''
      if (trimmed === '') {
        throw new HttpError(400, 'A destination is required.')
      }

      const byId = await lookupDestination(trimmed)
      if (byId) {
        return { ...byId, country: '', countryCode: '', timezone: null }
      }

      const { results } = await search(trimmed, 1)
      const location = results[0]
      if (!location) {
        throw new HttpError(404, `Could not locate "${trimmed}".`)
      }
      return location
    },
  }
}