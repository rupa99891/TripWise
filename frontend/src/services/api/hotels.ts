import type { Hotel, Paginated, RelatedQuery } from '../../types/api'
import { apiFetch } from './client'
import { queryString } from './query'

/** Lists hotels for a destination, paginated. */
export function fetchHotels(params: RelatedQuery): Promise<Paginated<Hotel>> {
  return apiFetch<Paginated<Hotel>>(`/api/hotels${queryString(params)}`)
}