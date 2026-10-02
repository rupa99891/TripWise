import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { HttpError } from '../../utils/http-error.js'
import { createMemoryCache } from './cache.js'
import {
  haversineDistanceKm,
  normalizeGeocoding,
  normalizeOpenMeteoForecast,
  weatherCodeToCondition,
} from './normalizers.js'
import { ExternalApiError } from './external-client.js'
import { createLocationService } from './location.service.js'
import { createWeatherService } from './weather.service.js'
import { createDistanceService } from './distance.service.js'
import type {
  GeocodingProvider,
  GeoLocation,
  RoutingProvider,
  TravelDistance,
  TravelMode,
  WeatherProvider,
} from './types.js'

/**
 * Mocked providers + an injectable clock — these tests never hit Open-Meteo,
 * OSRM, or MongoDB.
 */

function fakeClock(): { now(): number; advance(ms: number): void } {
  let now = 1_000_000
  return {
    now: () => now,
    advance(ms: number) {
      now += ms
    },
  }
}

const PARIS: GeoLocation = {
  name: 'Paris',
  country: 'France',
  countryCode: 'FR',
  latitude: 48.8566,
  longitude: 2.3522,
  timezone: 'Europe/Paris',
}

const LONDON: GeoLocation = {
  name: 'London',
  country: 'United Kingdom',
  countryCode: 'GB',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
}

function failingProvider(getError: () => Error): GeocodingProvider {
  return {
    name: 'fake-failing',
    search() {
      throw getError()
    },
  }
}

describe('createMemoryCache', () => {
  it('returns stored values before expiry', () => {
    const clock = fakeClock()
    const cache = createMemoryCache<string>({ defaultTtlMs: 1000, now: clock.now })
    cache.set('a', 'value')
    assert.equal(cache.get('a'), 'value')
  })

  it('returns undefined after the ttl expires', () => {
    const clock = fakeClock()
    const cache = createMemoryCache<string>({ defaultTtlMs: 1000, now: clock.now })
    cache.set('a', 'value')
    clock.advance(1001)
    assert.equal(cache.get('a'), undefined)
  })

  it('supports per-entry ttl and prunes expired entries on size read', () => {
    const clock = fakeClock()
    const cache = createMemoryCache<string>({ defaultTtlMs: 1000, now: clock.now })
    cache.set('a', 'value', 10)
    cache.set('b', 'value')
    clock.advance(11)
    assert.equal(cache.get('a'), undefined)
    assert.equal(cache.size, 1)
  })
})

describe('travel normalizers', () => {
  it('maps Open-Meteo geocoding results', () => {
    const locations = normalizeGeocoding({
      results: [
        { name: 'Paris', country: 'France', country_code: 'FR', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris' },
        { name: 'Paris', country: 'United States', country_code: 'US', latitude: 33.6609, longitude: -95.5555, timezone: 'America/Chicago' },
      ],
    })
    assert.equal(locations.length, 2)
    assert.equal(locations[0].name, 'Paris')
    assert.equal(locations[0].countryCode, 'FR')
    assert.equal(locations[0].timezone, 'Europe/Paris')
  })

  it('returns an empty list when the geocoding payload has no results', () => {
    assert.deepEqual(normalizeGeocoding({}), [])
  })

  it('flags a malformed geocoding payload as invalid', () => {
    assert.throws(() => normalizeGeocoding({ results: 'nope' }), (error: unknown) => {
      assert.ok(error instanceof ExternalApiError)
      assert.equal(error.code, 'invalid')
      return true
    })
  })

  it('normalizes a full forecast payload', () => {
    const { current, forecast } = normalizeOpenMeteoForecast({
      current: { temperature_2m: 18.2, precipitation: 0, weather_code: 2, wind_speed_10m: 12 },
      daily: {
        time: ['2026-05-01', '2026-05-02'],
        weather_code: [0, 61],
        temperature_2m_max: [22, 20],
        temperature_2m_min: [11, 12],
        precipitation_probability_max: [5, 80],
      },
    })
    assert.equal(current?.temperature, 18.2)
    assert.equal(current?.condition, 'Partly cloudy')
    assert.equal(forecast.length, 2)
    assert.equal(forecast[0].condition, 'Clear sky')
    assert.equal(forecast[1].condition, 'Light rain')
    assert.equal(forecast[0].date, '2026-05-01')
  })

  it('tolerates a forecast without current or daily blocks', () => {
    const { current, forecast } = normalizeOpenMeteoForecast({})
    assert.equal(current, null)
    assert.deepEqual(forecast, [])
  })

  it('flags a malformed current block as invalid', () => {
    assert.throws(() => normalizeOpenMeteoForecast({ current: { temperature_2m: 'warm' } }))
  })

  it('maps known and unknown weather codes to conditions', () => {
    assert.equal(weatherCodeToCondition(0), 'Clear sky')
    assert.equal(weatherCodeToCondition(73), 'Snowfall')
    assert.equal(weatherCodeToCondition(999), 'Unknown')
    assert.equal(weatherCodeToCondition(null), 'Unknown')
  })

  it('computes great-circle distances', () => {
    const km = haversineDistanceKm(LONDON, PARIS)
    assert.ok(km > 330 && km < 350, `expected ~344km, got ${km}`)
  })
})

describe('LocationService', () => {
  it('rejects an empty query', async () => {
    const service = createLocationService({ provider: failingProvider(() => new Error('should not call')) })
    await assert.rejects(service.search('   '), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 400)
      return true
    })
  })

  it('returns an empty result set when the provider finds nothing', async () => {
    const provider: GeocodingProvider = {
      name: 'fake',
      async search() {
        return []
      },
    }
    const service = createLocationService({ provider })
    const result = await service.search('nowhere')
    assert.deepEqual(result.results, [])
    assert.equal(result.cached, false)
  })

  it('maps provider failures to a friendly 502', async () => {
    const provider = failingProvider(() => new ExternalApiError('network', 'down'))
    const service = createLocationService({ provider })
    await assert.rejects(service.search('london'), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 502)
      return true
    })
  })

  it('caches results so the provider is not called twice', async () => {
    let calls = 0
    const provider: GeocodingProvider = {
      name: 'fake',
      async search() {
        calls += 1
        return [PARIS]
      },
    }
    const clock = fakeClock()
    const cache = createMemoryCache<GeoLocation[]>({ defaultTtlMs: 1000, now: clock.now })
    const service = createLocationService({ provider, cache })

    const first = await service.search('Paris')
    const second = await service.search('Paris')
    assert.equal(calls, 1)
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
    assert.equal(second.results[0]?.name, 'Paris')
  })

  it('resolves a destination id through the injected lookup', async () => {
    const service = createLocationService({
      lookupDestination: async () => ({ name: 'Paris', latitude: 48.8566, longitude: 2.3522 }),
    })
    const location = await service.resolve('64b000000000000000000000')
    assert.equal(location.name, 'Paris')
    assert.equal(location.latitude, 48.8566)
  })

  it('returns 404 when a place cannot be located', async () => {
    const provider: GeocodingProvider = {
      name: 'fake',
      async search() {
        return []
      },
    }
    const service = createLocationService({ provider, lookupDestination: async () => null })
    await assert.rejects(service.resolve('atlantis'), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 404)
      return true
    })
  })
})

describe('WeatherService', () => {
  const provider: WeatherProvider = {
    name: 'fake-weather',
    async fetchForecast() {
      return {
        current: null,
        forecast: [
          { date: '2026-05-01', weatherCode: 0, condition: 'Clear sky', temperatureMax: 22, temperatureMin: 11, precipitationProbability: 5 },
        ],
      }
    },
  }

  it('requires a destination or coordinates', async () => {
    const service = createWeatherService({ provider })
    await assert.rejects(service.getWeather({}), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 400)
      return true
    })
  })

  it('rejects out-of-range coordinates', async () => {
    const service = createWeatherService({ provider })
    await assert.rejects(service.getWeather({ latitude: 91, longitude: 0 }), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 400)
      return true
    })
  })

  it('rejects a days value outside 1..16', async () => {
    const service = createWeatherService({ provider })
    await assert.rejects(service.getWeather({ latitude: 48, longitude: 2, days: 20 }), (error: unknown) => {
      assert.ok(error instanceof HttpError)
      assert.equal(error.status, 400)
      return true
    })
  })

  it('returns a report for explicit coordinates and caches it', async () => {
    let calls = 0
    const counting: WeatherProvider = {
      name: 'fake-weather',
      async fetchForecast() {
        calls += 1
        return { current: null, forecast: [] }
      },
    }
    const clock = fakeClock()
    const cache = createMemoryCache<import('./types.js').WeatherReport>({ defaultTtlMs: 1000, now: clock.now })
    const service = createWeatherService({ provider: counting, cache })

    const first = await service.getWeather({ latitude: 48.8566, longitude: 2.3522, days: 5 })
    const second = await service.getWeather({ latitude: 48.8566, longitude: 2.3522, days: 5 })
    assert.equal(calls, 1)
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
    assert.equal(second.location.name, 'Selected location')
    assert.equal(second.forecast.length, 0)
  })

  it('resolves a destination via the location service', async () => {
    const service = createWeatherService({
      provider,
      locationService: {
        async search() {
          return { results: [PARIS], provider: 'fake', cached: false }
        },
        async resolve() {
          return PARIS
        },
      },
    })
    const report = await service.getWeather({ destination: 'paris' })
    assert.equal(report.location.name, 'Paris')
    assert.equal(report.provider, 'fake-weather')
  })

  it('maps provider failures to a friendly 502', async () => {
    const failing: WeatherProvider = {
      name: 'fake-weather',
      async fetchForecast() {
        throw new ExternalApiError('timeout', 'slow')
      },
    }
    const service = createWeatherService({ provider: failing })
    await assert.rejects(
      service.getWeather({ latitude: 48, longitude: 2 }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError)
        assert.equal(error.status, 502)
        return true
      },
    )
  })

  it('defaults days to 7 when not provided', async () => {
    let requestedDays: number | null = null
    const probe: WeatherProvider = {
      name: 'fake-weather',
      async fetchForecast(input) {
        requestedDays = input.days
        return { current: null, forecast: [] }
      },
    }
    const service = createWeatherService({ provider: probe })
    await service.getWeather({ latitude: 48, longitude: 2 })
    assert.equal(requestedDays, 7)
  })
})

describe('DistanceService', () => {
  const routing: RoutingProvider = {
    name: 'fake-osrm',
    async route() {
      return { distanceKm: 5.2, durationMinutes: 12 }
    },
  }

  it('returns routed distance and duration for coordinates', async () => {
    const service = createDistanceService({ routeProvider: routing })
    const result = await service.getDistance({
      originLatitude: LONDON.latitude,
      originLongitude: LONDON.longitude,
      destinationLatitude: PARIS.latitude,
      destinationLongitude: PARIS.longitude,
    })
    assert.equal(result.distanceKm, 5.2)
    assert.equal(result.durationMinutes, 12)
    assert.equal(result.provider, 'fake-osrm')
    assert.equal(result.cached, false)
  })

  it('falls back to great-circle distance when routing fails', async () => {
    const failing: RoutingProvider = {
      name: 'fake-osrm',
      async route() {
        throw new ExternalApiError('http', 'down', 503)
      },
    }
    const service = createDistanceService({ routeProvider: failing })
    const result: TravelDistance = await service.getDistance({
      originLatitude: LONDON.latitude,
      originLongitude: LONDON.longitude,
      destinationLatitude: PARIS.latitude,
      destinationLongitude: PARIS.longitude,
    })
    assert.equal(result.provider, 'haversine')
    assert.equal(result.durationMinutes, null)
    assert.ok(result.distanceKm > 330 && result.distanceKm < 350)
  })

  it('caches routed results', async () => {
    let calls = 0
    const counting: RoutingProvider = {
      name: 'fake-osrm',
      async route() {
        calls += 1
        return { distanceKm: 5.2, durationMinutes: 12 }
      },
    }
    const clock = fakeClock()
    const cache = createMemoryCache<TravelDistance>({ defaultTtlMs: 1000, now: clock.now })
    const service = createDistanceService({ routeProvider: counting, cache })
    const input = {
      originLatitude: LONDON.latitude,
      originLongitude: LONDON.longitude,
      destinationLatitude: PARIS.latitude,
      destinationLongitude: PARIS.longitude,
    }
    const first = await service.getDistance(input)
    const second = await service.getDistance(input)
    assert.equal(calls, 1)
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
  })

  it('rejects an invalid travel mode', async () => {
    const service = createDistanceService({ routeProvider: routing })
    // Cast is intentional: the public type only admits valid modes, but the
    // service must still guard against malformed requests at runtime.
    await assert.rejects(
      service.getDistance({ mode: 'teleport' as TravelMode | undefined }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError)
        assert.equal(error.status, 400)
        return true
      },
    )
  })

  it('requires an origin when no coordinates are given', async () => {
    const service = createDistanceService({ routeProvider: routing })
    await assert.rejects(
      service.getDistance({ destination: 'paris' }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError)
        assert.equal(error.status, 400)
        return true
      },
    )
  })
})