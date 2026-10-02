import type { HealthResponse } from '../../types/api'
import { apiFetch } from './client'

/** Calls the backend health endpoint. */
export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>('/api/health')
}