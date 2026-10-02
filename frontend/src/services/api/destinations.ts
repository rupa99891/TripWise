import type { Destination, DestinationQuery, Paginated } from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Lists destinations, optionally filtered/paginated. */
export function fetchDestinations(params: DestinationQuery = {}): Promise<Paginated<Destination>> {
  return apiFetch<Paginated<Destination>>(`/api/destinations${queryString(params)}`)
}

/** Fetches a single destination by id. */
export function fetchDestination(id: string): Promise<Destination> {
  return apiFetch<Destination>(`/api/destinations/${id}`)
}