import type { OptimizerRequest, OptimizerResponse } from '../../types/api'
import { apiFetch } from './client'

/** Runs the rule-based trip optimizer on the backend for the given request. */
export function optimizeTrip(input: OptimizerRequest): Promise<OptimizerResponse> {
  return apiFetch<OptimizerResponse>('/api/optimizer/optimize', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}