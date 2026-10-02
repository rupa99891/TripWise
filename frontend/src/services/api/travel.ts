import type {
  DistanceQuery,
  LocationSearchResult,
  TravelDistance,
  WeatherQuery,
  WeatherReport,
} from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Fetches current + forecast weather for a destination (id or name) or coordinates. */
export function fetchWeather(params: WeatherQuery): Promise<WeatherReport> {
  return apiFetch<WeatherReport>(`/api/weather${queryString(params)}`)
}

/** Searches the geocoding provider for places matching a query. */
export function searchLocations(query: string, limit?: number): Promise<LocationSearchResult> {
  return apiFetch<LocationSearchResult>(`/api/location/search${queryString({ q: query, limit })}`)
}

/** Fetches travel distance/estimated duration between an origin and a destination. */
export function fetchTravelDistance(params: DistanceQuery): Promise<TravelDistance> {
  return apiFetch<TravelDistance>(`/api/distance${queryString(params)}`)
}