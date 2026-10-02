import type { BudgetCalculateInput, BudgetConfig, BudgetResult } from '../../types/api'
import { apiFetch } from './client'

/** Fetches the food plans and defaults used by the budget calculator. */
export function fetchBudgetConfig(): Promise<BudgetConfig> {
  return apiFetch<BudgetConfig>('/api/budget/config')
}

/** Runs the backend budget calculation for a trip. */
export function calculateBudget(input: BudgetCalculateInput): Promise<BudgetResult> {
  return apiFetch<BudgetResult>('/api/budget/calculate', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}