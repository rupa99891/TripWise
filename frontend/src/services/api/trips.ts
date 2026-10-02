import type { Paginated, PaginationParams, Trip, TripInput } from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Lists trips, newest first, paginated. */
export function fetchTrips(params: PaginationParams = {}): Promise<Paginated<Trip>> {
  return apiFetch<Paginated<Trip>>(`/api/trips${queryString(params)}`)
}

/** Fetches a single trip by id. */
export function fetchTrip(id: string): Promise<Trip> {
  return apiFetch<Trip>(`/api/trips/${id}`)
}

/** Creates a new trip. */
export function createTrip(input: TripInput): Promise<Trip> {
  return apiFetch<Trip>('/api/trips', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}