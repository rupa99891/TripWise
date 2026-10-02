export type FoodPlanLevel = 'budget' | 'standard' | 'premium'

export interface FoodPlan {
  id: FoodPlanLevel
  name: string
  perPersonPerDay: number
  /** Short human description of what the plan covers. */
  description: string
}

/** Daily per-person food estimates used by the budget calculator. */
export const FOOD_PLANS: FoodPlan[] = [
  {
    id: 'budget',
    name: 'Budget',
    perPersonPerDay: 500,
    description: 'Save on meals with local eateries and simple, filling food.',
  },
  {
    id: 'standard',
    name: 'Standard',
    perPersonPerDay: 800,
    description: 'A balanced mix of cafés and mid-range restaurants.',
  },
  {
    id: 'premium',
    name: 'Premium',
    perPersonPerDay: 1200,
    description: 'Dine comfortably in top-rated restaurants throughout the trip.',
  },
]

/** Used when the request does not provide a transport figure. */
export const DEFAULT_TRANSPORT_BUDGET = 3000

/** Used when the request does not provide a miscellaneous percentage. */
export const DEFAULT_MISCELLANEOUS_PERCENTAGE = 10

export const MIN_MISCELLANEOUS_PERCENTAGE = 0
export const MAX_MISCELLANEOUS_PERCENTAGE = 100

/** Resolves a validated food plan id to its configuration. */
export function getFoodPlan(id: FoodPlanLevel): FoodPlan {
  return FOOD_PLANS.find((plan) => plan.id === id) ?? FOOD_PLANS[1]
}