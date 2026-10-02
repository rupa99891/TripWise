import { useEffect, useState } from 'react'
import { fetchHealth } from '../services/api/health'
import type { HealthResponse } from '../types/api'

export type HealthStatus =
  | { state: 'loading' }
  | { state: 'ok'; data: HealthResponse }
  | { state: 'error'; message: string }

/** Fetches backend health status once, handling loading/error states. */
export function useHealthCheck(): HealthStatus {
  const [status, setStatus] = useState<HealthStatus>({ state: 'loading' })

  useEffect(() => {
    let cancelled = false

    fetchHealth()
      .then((data) => {
        if (!cancelled) setStatus({ state: 'ok', data })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Unknown error'
          setStatus({ state: 'error', message })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  return status
}