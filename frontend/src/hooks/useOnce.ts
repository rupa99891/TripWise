import { useEffect, useState } from 'react'
import { errorMessage } from '../utils/error'

export type LoadPhase = 'loading' | 'ready' | 'error'

export interface UseOnceResult<T> {
  data: T | null
  phase: LoadPhase
  error: string | null
  reload: () => void
}

/**
 * Runs an async `loader` on mount and again whenever `loader` or the
 * `reload` attempt changes. Used for single-shot fetches such as a
 * destination's related data.
 */
export function useOnce<T>(loader: () => Promise<T>): UseOnceResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [phase, setPhase] = useState<LoadPhase>('loading')
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    loader()
      .then((result) => {
        if (!cancelled) {
          setData(result)
          setPhase('ready')
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(errorMessage(loadError))
          setPhase('error')
        }
      })

    return () => {
      cancelled = true
    }
  }, [loader, attempt])

  /** Re-run the loader after an error. */
  function reload() {
    setPhase('loading')
    setError(null)
    setAttempt((current) => current + 1)
  }

  return { data, phase, error, reload }
}