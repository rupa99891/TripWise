/**
 * Shared types for the Phase 7 external travel APIs.
 *
 * Providers are behind small interfaces so the Open-Meteo / OSRM providers can
 * be swapped later without touching callers. Only normalized shapes ever leave
 * this subsystem.
 */

/** A resolved place with coordinates (geocoded or from the database). */
export interface GeoLocation {
  name: string
  country: string
  countryCode: string
  latitude: number
  longitude: number
  timezone: string | null
}

export interface LocationSearchResult {
  results: GeoLocation[]
  provider: string
  cached: boolean
}

export interface CurrentWeather {
  temperature: number
  precipitation: number | null
  weatherCode: number | null
  condition: string
  windSpeed: number | null
}

export interface WeatherDay {
  date: string
  weatherCode: number | null
  condition: string
  temperatureMax: number
  temperatureMin: number
  precipitationProbability: number | null
}

export interface WeatherReport {
  location: GeoLocation
  current: CurrentWeather | null
  forecast: WeatherDay[]
  provider: string
  cached: boolean
  fetchedAt: string
}

export type TravelMode = 'driving' | 'walking' | 'cycling'

export interface TravelDistance {
  origin: GeoLocation
  destination: GeoLocation
  distanceKm: number
  durationMinutes: number | null
  mode: string
  provider: string
  cached: boolean
}

// --- Provider contracts ------------------------------------------------------

export interface GeocodingProvider {
  readonly name: string
  search(query: string, limit: number): Promise<GeoLocation[]>
}

export interface WeatherProvider {
  readonly name: string
  fetchForecast(input: { latitude: number; longitude: number; days: number }): Promise<{
    current: CurrentWeather | null
    forecast: WeatherDay[]
  }>
}

export interface RoutingProvider {
  readonly name: string
  route(input: { origin: GeoLocation; destination: GeoLocation; mode: TravelMode }): Promise<{
    distanceKm: number
    durationMinutes: number
  }>
}

/** Resolves a destination id to persisted coordinates when it exists. */
export type DestinationLookup = (
  id: string,
) => Promise<{ name: string; latitude: number; longitude: number } | null>

// --- Service contracts -------------------------------------------------------

export interface LocationService {
  search(query: string, limit?: number): Promise<LocationSearchResult>
  /** Resolves an id (database) or a place name (geocoding) to coordinates. */
  resolve(value: string): Promise<GeoLocation>
}

export interface WeatherService {
  getWeather(input: {
    destination?: string
    name?: string
    latitude?: number
    longitude?: number
    days?: number
  }): Promise<WeatherReport>
}

export interface DistanceService {
  getDistance(input: {
    origin?: string
    destination?: string
    originLatitude?: number
    originLongitude?: number
    destinationLatitude?: number
    destinationLongitude?: number
    mode?: TravelMode
  }): Promise<TravelDistance>
}