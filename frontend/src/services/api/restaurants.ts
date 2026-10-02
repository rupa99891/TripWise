import type { Paginated, RelatedQuery, Restaurant } from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Lists restaurants for a destination, paginated. */
export function fetchRestaurants(params: RelatedQuery): Promise<Paginated<Restaurant>> {
  return apiFetch<Paginated<Restaurant>>(`/api/restaurants${queryString(params)}`)
}