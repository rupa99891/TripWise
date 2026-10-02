/** Shape of the GET /api/health response. */
export interface HealthResponse {
  status: 'ok' | 'degraded'
  message: string
  uptime: number
  timestamp: string
  database: 'connected' | 'disconnected'
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Wrapper returned by all paginated collection endpoints. */
export interface Paginated<T> {
  data: T[]
  pagination: PaginationMeta
}

export interface PaginationOptions {
  page: number
  limit: number
}

/** Query filters accepted by GET /api/destinations. */
export interface DestinationFilters {
  search?: string
  category?: string
  city?: string
  country?: string
}