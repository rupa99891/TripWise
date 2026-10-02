import { env } from '../../config/env.js'
import { HttpError } from '../../utils/http-error.js'
import { createMemoryCache, type Cache } from './cache.js'
import { ExternalApiError, fetchJson } from './external-client.js'
import { haversineDistanceKm, isValidLatitude, isValidLongitude } from './normalizers.js'
import { createLocationService } from './location.service.js'
import { logger } from '../../utils/logger.js'
import type {
  DistanceService,
  GeoLocation,
  RoutingProvider,
  TravelDistance,
  TravelMode,
} from './types.js'

const TRAVEL_MODES: readonly TravelMode[] = ['driving', 'walking', 'cycling']

function createOsrmRoutingProvider(deps: {
  baseUrl?: string
  timeoutMs?: number
  apiKey?: string
} = {}): RoutingProvider {
  const baseUrl = (deps.baseUrl ?? env.routingBaseUrl).replace(/\/+$/, '')

  return {
    name: 'osrm',
    async route(input) {
      const url =
        `${baseUrl}/route/v1/${input.mode}` +
        `/${input.origin.longitude},${input.origin.latitude}` +
        `;${input.destination.longitude},${input.destination.latitude}` +
        `?overview=false`
      const raw = await fetchJson(url, {
        timeoutMs: deps.timeoutMs ?? env.externalApiTimeoutMs,
        apiKey: deps.apiKey,
      })
      return normalizeOsrmRoute(raw)
    },
  }
}

function normalizeOsrmRoute(raw: unknown): { distanceKm: number; durationMinutes: number } {
  const body = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : null
  if (!body || body.code !== 'Ok' || !Array.isArray(body.routes) || body.routes.length === 0) {
    throw new ExternalApiError('invalid', 'No route found for the given coordinates.')
  }
  const route =
    typeof body.routes[0] === 'object' && body.routes[0] !== null
      ? (body.routes[0] as Record<string, unknown>)
      : null
  if (
    !route ||
    typeof route.distance !== 'number' ||
    !Number.isFinite(route.distance) ||
    typeof route.duration !== 'number' ||
    !Number.isFinite(route.duration)
  ) {
    throw new ExternalApiError('invalid', 'No route found for the given coordinates.')
  }
  return {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMinutes: Math.round(route.duration / 60),
  }
}

function greatCircle(distanceKm: number, from: GeoLocation, to: GeoLocation): TravelDistance {
  return {
    origin: from,
    destination: to,
    distanceKm,
    durationMinutes: null,
    mode: 'great-circle',
    provider: 'haversine',
    cached: false,
  }
}

export function createDistanceService(deps: {
  routeProvider?: RoutingProvider
  locationService?: ReturnType<typeof createLocationService>
  cache?: Cache<TravelDistance>
} = {}): DistanceService {
  const routeProvider = deps.routeProvider ?? createOsrmRoutingProvider()
  const locationService = deps.locationService ?? createLocationService()
  const cache = deps.cache ?? createMemoryCache<TravelDistance>({ defaultTtlMs: env.distanceCacheTtlMs })

  async function resolvePoint(
    raw: string | undefined,
    rawLatitude: number | undefined,
    rawLongitude: number | undefined,
    label: string,
  ): Promise<GeoLocation> {
    if (raw !== undefined) {
      return locationService.resolve(raw)
    }
    const latitude = rawLatitude
    const longitude = rawLongitude
    if (latitude === undefined || longitude === undefined) {
      throw new HttpError(400, `Provide "${label}" (a place), or ${label}Latitude/${label}Longitude.`)
    }
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      throw new HttpError(400, 'Latitude or longitude is out of range.')
    }
    return {
      name: `${latitude}, ${longitude}`,
      country: '',
      countryCode: '',
      latitude,
      longitude,
      timezone: null,
    }
  }

  return {
    async getDistance(input) {
      const mode = input.mode ?? 'driving'
      if (!TRAVEL_MODES.includes(mode)) {
        throw new HttpError(400, '"mode" must be one of: driving, walking, cycling.')
      }

      const origin = await resolvePoint(
        input.origin,
        input.originLatitude,
        input.originLongitude,
        'origin',
      )
      const destination = await resolvePoint(
        input.destination,
        input.destinationLatitude,
        input.destinationLongitude,
        'destination',
      )

      const cacheKey = `distance:${mode}:${origin.latitude},${origin.longitude};${destination.latitude},${destination.longitude}`
      const cached = cache.get(cacheKey)
      if (cached) {
        return { ...cached, cached: true }
      }

      try {
        const { distanceKm, durationMinutes } = await routeProvider.route({
          origin,
          destination,
          mode,
        })
        const routed: TravelDistance = {
          origin,
          destination,
          distanceKm,
          durationMinutes,
          mode,
          provider: routeProvider.name,
          cached: false,
        }
        cache.set(cacheKey, routed)
        return routed
      } catch (error) {
        if (error instanceof HttpError) {
          throw error
        }
        if (error instanceof ExternalApiError) {
          logger.error(`${routeProvider.name} routing provider failed, using great-circle fallback.`, {
            code: error.code,
            status: error.status ?? null,
            message: error.message,
          })
        } else {
          throw error
        }
      }

      const distanceKm =
        Math.round(haversineDistanceKm(origin, destination) * 10) / 10
      const fallback = greatCircle(distanceKm, origin, destination)
      cache.set(cacheKey, fallback)
      return fallback
    },
  }
}