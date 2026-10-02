import { useEffect, useState } from 'react'
import { calculateBudget } from '../services/api/budget'
import type { BudgetCalculateInput, BudgetResult } from '../types/api'
import { errorMessage } from '../utils/error'
import { useDebouncedValue } from './useDebouncedValue'

export const ESTIMATE_DEBOUNCE_MS = 350

interface EstimateMeta {
  /** The serialized input this meta corresponds to. */
  key: string
  status: 'ready' | 'error'
  estimate: BudgetResult | null
  error: string | null
}

export interface UseBudgetEstimateResult {
  /** Last successful estimate; stays visible while a newer one loads. */
  estimate: BudgetResult | null
  /** True while a newer estimate is being computed. */
  loading: boolean
  error: string | null
  refresh: () => void
}

/**
 * Live cost estimate for the current trip selections. The payload is
 * serialized and re-sent to the backend budget calculator after a short
 * debounce, whenever the user changes travelers, days, hotel, food plan,
 * attractions or transport. The backend remains the source of truth.
 */
export function useBudgetEstimate(input: BudgetCalculateInput | null): UseBudgetEstimateResult {
  const [meta, setMeta] = useState<EstimateMeta>({
    key: '',
    status: 'ready',
    estimate: null,
    error: null,
  })
  const [attempt, setAttempt] = useState(0)
  const serialized = useDebouncedValue(input ? JSON.stringify(input) : null, ESTIMATE_DEBOUNCE_MS)

  useEffect(() => {
    if (!serialized) return
    let cancelled = false

    calculateBudget(JSON.parse(serialized) as BudgetCalculateInput)
      .then((estimate) => {
        if (!cancelled) setMeta({ key: serialized, status: 'ready', estimate, error: null })
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setMeta({ key: serialized, status: 'error', estimate: null, error: errorMessage(reason) })
        }
      })

    return () => {
      cancelled = true
    }
  }, [serialized, attempt])

  const loading = serialized !== null && meta.key !== serialized
  const error = meta.key === serialized && meta.status === 'error' ? meta.error : null

  /** Re-run the calculation for the current selections. */
  function refresh() {
    setAttempt((current) => current + 1)
  }

  return { estimate: meta.estimate, loading, error, refresh }
}