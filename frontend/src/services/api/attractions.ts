import type { Attraction, Paginated, RelatedQuery } from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Lists attractions for a destination, paginated. */
export function fetchAttractions(params: RelatedQuery): Promise<Paginated<Attraction>> {
  return apiFetch<Paginated<Attraction>>(`/api/attractions${queryString(params)}`)
}