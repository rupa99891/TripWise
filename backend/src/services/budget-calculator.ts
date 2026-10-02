import {
  DEFAULT_MISCELLANEOUS_PERCENTAGE,
  DEFAULT_TRANSPORT_BUDGET,
  FOOD_PLANS,
  MAX_MISCELLANEOUS_PERCENTAGE,
  MIN_MISCELLANEOUS_PERCENTAGE,
  type FoodPlanLevel,
} from '../config/budget.js'
import { HttpError } from '../utils/http-error.js'

/** Rooms required for a group: seats are shared two per room. */
export function assignRooms(travelers: number): number {
  return Math.ceil(travelers / 2)
}

/** Nights on the ground: the arrival day does not count as a night. */
export function calculateNights(days: number): number {
  return Math.max(days - 1, 0)
}

/** Removes duplicate ids while preserving their first-seen order. */
export function deduplicateIds(ids: string[]): string[] {
  return [...new Set(ids)]
}

/** Validates a food plan selector, defaulting to "standard". */
export function normalizeFoodPlan(value: unknown): FoodPlanLevel {
  if (value === undefined || value === null || value === '') return 'standard'
  if (typeof value !== 'string') {
    throw new HttpError(400, 'foodPlan must be one of: budget, standard, premium')
  }
  const id = value.toLowerCase() as FoodPlanLevel
  if (!FOOD_PLANS.some((plan) => plan.id === id)) {
    throw new HttpError(400, 'foodPlan must be one of: budget, standard, premium')
  }
  return id
}

/** Validates an optional miscellaneous percentage, defaulting to 10. */
export function normalizeMiscellaneousPercentage(value: unknown): number {
  if (value === undefined || value === null || value === '') {
    return DEFAULT_MISCELLANEOUS_PERCENTAGE
  }
  if (
    typeof value !== 'number' ||
    Number.isNaN(value) ||
    value < MIN_MISCELLANEOUS_PERCENTAGE ||
    value > MAX_MISCELLANEOUS_PERCENTAGE
  ) {
    throw new HttpError(
      400,
      `miscellaneousPercentage must be a number between ${MIN_MISCELLANEOUS_PERCENTAGE} and ${MAX_MISCELLANEOUS_PERCENTAGE}`,
    )
  }
  return value
}

/** Validates an optional transport budget, defaulting to the configured amount. */
export function normalizeTransportBudget(value: unknown): number {
  if (value === undefined || value === null || value === '') {
    return DEFAULT_TRANSPORT_BUDGET
  }
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    throw new HttpError(400, 'transportBudget must be a non-negative number')
  }
  return value
}

export interface NormalizedBudgetRequest {
  travelers: number
  days: number
  budget: number
  hotelId: string | null
  foodPlan: FoodPlanLevel
  miscellaneousPercentage: number
  transportBudget: number
  attractionIds: string[]
}

/**
 * Validates and cleans the raw request body into the shape the budget
 * calculator and service consume. Throws HttpError(400) on bad input.
 */
export function normalizeBudgetRequest(raw: Record<string, unknown>): NormalizedBudgetRequest {
  const { travelers, days, budget } = raw

  if (!Number.isInteger(travelers) || (travelers as number) < 1) {
    throw new HttpError(400, 'travelers must be a whole number of at least 1')
  }
  if (!Number.isInteger(days) || (days as number) < 1) {
    throw new HttpError(400, 'days must be a whole number of at least 1')
  }
  if (typeof budget !== 'number' || Number.isNaN(budget) || budget < 0) {
    throw new HttpError(400, 'budget must be a non-negative number')
  }

  const hotelId =
    typeof raw.hotelId === 'string' && raw.hotelId.trim() !== '' ? raw.hotelId.trim() : null
  const attractionIds = Array.isArray(raw.attractionIds)
    ? raw.attractionIds.filter((id): id is string => typeof id === 'string')
    : []

  return {
    travelers: travelers as number,
    days: days as number,
    budget: budget as number,
    hotelId,
    foodPlan: normalizeFoodPlan(raw.foodPlan),
    miscellaneousPercentage: normalizeMiscellaneousPercentage(raw.miscellaneousPercentage),
    transportBudget: normalizeTransportBudget(raw.transportBudget),
    attractionIds,
  }
}

export interface BudgetCalculatorInput {
  travelers: number
  days: number
  budget: number
  /** null when no hotel was selected. */
  hotelPricePerNight: number | null
  foodPlan: { perPersonPerDay: number }
  /** De-duplicated entry fee list; empty when nothing is selected. */
  attractionEntryFees: number[]
  transportBudget: number
  miscellaneousPercentage: number
}

export interface BudgetBreakdown {
  accommodation: number
  food: number
  attractions: number
  transport: number
  miscellaneous: number
}

export interface BudgetCalculation {
  rooms: number
  nights: number
  breakdown: BudgetBreakdown
  subtotal: number
  total: number
  remaining: number
  perPerson: number
}

/**
 * Core budget math. Hotel cost is always `rooms x pricePerNight x nights`;
 * travelers never multiply the hotel price directly.
 */
export function calculateBudget(input: BudgetCalculatorInput): BudgetCalculation {
  const travelers = input.travelers
  const rooms = assignRooms(travelers)
  const nights = calculateNights(input.days)

  const accommodation =
    input.hotelPricePerNight == null ? 0 : rooms * input.hotelPricePerNight * nights
  const food = travelers * input.days * input.foodPlan.perPersonPerDay
  const attractions =
    input.attractionEntryFees.reduce((sum, fee) => sum + fee, 0) * travelers
  const transport = input.transportBudget

  const subtotal = accommodation + food + attractions + transport
  const miscellaneous = Math.round((subtotal * input.miscellaneousPercentage) / 100)
  const total = subtotal + miscellaneous
  const remaining = Math.round((input.budget - total) * 100) / 100
  const perPerson = Math.round((total / travelers) * 100) / 100

  return {
    rooms,
    nights,
    breakdown: {
      accommodation,
      food,
      attractions,
      transport,
      miscellaneous,
    },
    subtotal,
    total,
    remaining,
    perPerson,
  }
}