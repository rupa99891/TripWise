/**
 * Pure normalization + math helpers for the travel providers.
 * Kept free of I/O so they can be unit-tested without mocking anything.
 */

import type { CurrentWeather, GeoLocation, WeatherDay } from './types.js'
import { ExternalApiError } from './external-client.js'

const WEATHER_CODE_CONDITIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  56: 'Freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Heavy freezing rain',
  71: 'Light snowfall',
  73: 'Snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Light rain showers',
  81: 'Rain showers',
  82: 'Violent rain showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
}

export function weatherCodeToCondition(code: number | null | undefined): string {
  if (typeof code !== 'number') {
    return 'Unknown'
  }
  return WEATHER_CODE_CONDITIONS[code] ?? 'Unknown'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ExternalApiError('invalid', 'External API returned an invalid payload.')
  }
  return value as Record<string, unknown>
}

function optionalNumber(value: unknown): number | null {
  return isFiniteNumber(value) ? value : null
}

/** Normalizes an Open-Meteo Geocoding API search response. */
export function normalizeGeocoding(raw: unknown): GeoLocation[] {
  const body = asRecord(raw)
  const results = body.results

  if (results === undefined) {
    return []
  }
  if (!Array.isArray(results)) {
    throw new ExternalApiError('invalid', 'External API returned an invalid geocoding payload.')
  }

  const locations: GeoLocation[] = []
  for (const entry of results) {
    const item = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : null
    if (!item) {
      continue
    }
    const latitude = optionalNumber(item.latitude)
    const longitude = optionalNumber(item.longitude)
    if (typeof item.name !== 'string' || latitude === null || longitude === null) {
      continue
    }
    locations.push({
      name: item.name,
      country: typeof item.country === 'string' ? item.country : '',
      countryCode: typeof item.country_code === 'string' ? item.country_code : '',
      latitude,
      longitude,
      timezone: typeof item.timezone === 'string' ? item.timezone : null,
    })
  }
  return locations
}

/** Normalizes an Open-Meteo Forecast API response. Missing current/day blocks are fine; malformed ones are not. */
export function normalizeOpenMeteoForecast(raw: unknown): {
  current: CurrentWeather | null
  forecast: WeatherDay[]
} {
  const body = asRecord(raw)

  let current: CurrentWeather | null = null
  if (body.current !== undefined && body.current !== null) {
    const now = asRecord(body.current)
    const temperature = optionalNumber(now.temperature_2m)
    if (temperature === null) {
      throw new ExternalApiError('invalid', 'External API returned an invalid forecast payload.')
    }
    current = {
      temperature,
      precipitation: optionalNumber(now.precipitation),
      weatherCode: optionalNumber(now.weather_code),
      condition: weatherCodeToCondition(optionalNumber(now.weather_code)),
      windSpeed: optionalNumber(now.wind_speed_10m),
    }
  }

  const forecast: WeatherDay[] = []
  if (body.daily !== undefined && body.daily !== null) {
    const daily = asRecord(body.daily)
    if (!Array.isArray(daily.time)) {
      throw new ExternalApiError('invalid', 'External API returned an invalid forecast payload.')
    }
    const times = daily.time as unknown[]
    const codes = Array.isArray(daily.weather_code) ? (daily.weather_code as unknown[]) : []
    const maxes = Array.isArray(daily.temperature_2m_max)
      ? (daily.temperature_2m_max as unknown[])
      : []
    const mins = Array.isArray(daily.temperature_2m_min)
      ? (daily.temperature_2m_min as unknown[])
      : []
    const probabilities = Array.isArray(daily.precipitation_probability_max)
      ? (daily.precipitation_probability_max as unknown[])
      : []

    for (let index = 0; index < times.length; index += 1) {
      const time = times[index]
      const max = maxes[index]
      const min = mins[index]
      if (typeof time !== 'string' || !isFiniteNumber(max) || !isFiniteNumber(min)) {
        continue
      }
      const code = optionalNumber(codes[index])
      forecast.push({
        date: time,
        weatherCode: code,
        condition: weatherCodeToCondition(code),
        temperatureMax: max,
        temperatureMin: min,
        precipitationProbability: optionalNumber(probabilities[index]),
      })
    }
  }

  return { current, forecast }
}

/** Great-circle distance in kilometres (fallback when routing is unavailable). */
export function haversineDistanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRadians = (value: number): number => (value * Math.PI) / 180
  const earthRadiusKm = 6371

  const dLat = toRadians(b.latitude - a.latitude)
  const dLon = toRadians(b.longitude - a.longitude)
  const lat1 = toRadians(a.latitude)
  const lat2 = toRadians(b.latitude)

  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return earthRadiusKm * 2 * Math.asin(Math.sqrt(h))
}

export function isValidLatitude(value: number): boolean {
  return isFiniteNumber(value) && value >= -90 && value <= 90
}

export function isValidLongitude(value: number): boolean {
  return isFiniteNumber(value) && value >= -180 && value <= 180
}