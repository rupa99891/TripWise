import { env } from '../../config/env.js'
import { HttpError } from '../../utils/http-error.js'
import { createMemoryCache, type Cache } from './cache.js'
import { fetchJson } from './external-client.js'
import { runProvider } from './helpers.js'
import { createLocationService } from './location.service.js'
import { isValidLatitude, isValidLongitude, normalizeOpenMeteoForecast } from './normalizers.js'
import type { GeoLocation, WeatherProvider, WeatherReport, WeatherService } from './types.js'

function createOpenMeteoWeatherProvider(deps: {
  baseUrl?: string
  timeoutMs?: number
  apiKey?: string
} = {}): WeatherProvider {
  const baseUrl = (deps.baseUrl ?? env.weatherBaseUrl).replace(/\/+$/, '')

  return {
    name: 'open-meteo',
    async fetchForecast(input) {
      const url =
        `${baseUrl}/forecast` +
        `?latitude=${encodeURIComponent(String(input.latitude))}` +
        `&longitude=${encodeURIComponent(String(input.longitude))}` +
        `&current=temperature_2m,precipitation,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&forecast_days=${encodeURIComponent(String(input.days))}` +
        `&timezone=auto`
      const raw = await fetchJson(url, {
        timeoutMs: deps.timeoutMs ?? env.externalApiTimeoutMs,
        apiKey: deps.apiKey,
      })
      return normalizeOpenMeteoForecast(raw)
    },
  }
}

function parseDays(value: number | undefined): number {
  if (value === undefined) {
    return 7
  }
  if (!Number.isInteger(value) || value < 1 || value > 16) {
    throw new HttpError(400, '"days" must be a whole number between 1 and 16.')
  }
  return value
}

export function createWeatherService(deps: {
  provider?: WeatherProvider
  locationService?: ReturnType<typeof createLocationService>
  cache?: Cache<WeatherReport>
} = {}): WeatherService {
  const provider = deps.provider ?? createOpenMeteoWeatherProvider()
  const locationService = deps.locationService ?? createLocationService()
  const cache = deps.cache ?? createMemoryCache<WeatherReport>({ defaultTtlMs: env.weatherCacheTtlMs })

  return {
    async getWeather(input) {
      const days = parseDays(input.days)

      let location: GeoLocation
      const latitude = input.latitude
      const longitude = input.longitude

      if (latitude === undefined && longitude === undefined) {
        if (!input.destination) {
          throw new HttpError(400, 'Provide a "destination" or both latitude and longitude.')
        }
        location = await locationService.resolve(input.destination)
      } else if (latitude === undefined || longitude === undefined) {
        throw new HttpError(400, 'Both latitude and longitude are required together.')
      } else if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
        throw new HttpError(400, 'Latitude or longitude is out of range.')
      } else {
        location = {
          name: input.name ?? 'Selected location',
          country: '',
          countryCode: '',
          latitude,
          longitude,
          timezone: null,
        }
      }

      const cacheKey = `weather:${location.latitude}:${location.longitude}:${days}`
      const cached = cache.get(cacheKey)
      if (cached) {
        return { ...cached, cached: true }
      }

      const { current, forecast } = await runProvider(provider.name, () =>
        provider.fetchForecast({ latitude: location.latitude, longitude: location.longitude, days }),
      )

      const report: WeatherReport = {
        location,
        current,
        forecast,
        provider: provider.name,
        cached: false,
        fetchedAt: new Date().toISOString(),
      }
      cache.set(cacheKey, report)
      return report
    },
  }
}