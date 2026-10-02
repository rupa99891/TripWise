import {
  DEFAULT_MISCELLANEOUS_PERCENTAGE,
  DEFAULT_TRANSPORT_BUDGET,
  type FoodPlan,
  type FoodPlanLevel,
} from '../config/budget.js'
import { HttpError } from '../utils/http-error.js'
import { assignRooms, calculateBudget, calculateNights } from './budget-calculator.js'

/*
 * Trip Optimizer engine (pure, deterministic).
 *
 * Candidate strategy
 * ------------------
 * Candidate combinations are a bounded product of:
 *   `consideredHotels` x `foodPlansToEvaluate` x `attractionOptions`
 * - Hotels are pre-filtered by availability (roomsAvailable >= required
 *   rooms), sorted by price then name for a deterministic order, and capped
 *   at MAX_HOTELS_CONSIDERED so worst-case candidate counts stay small.
 * - Food plans come from the shared budget configuration. Only the selected
 *   plan is evaluated when one is given; otherwise every plan is evaluated.
 * - Attractions are NOT enumerated exhaustively. When the user pins
 *   attractions those are used exactly (duplicates are dropped). Otherwise
 *   we evaluate a small, deterministic set: no attractions plus the top 1,
 *   top 2 and top 3 attractions when sorted by (preferred category first,
 *   rating descending, cheaper entry fee, name). That keeps generated
 *   combinations practical while still exploring value/coverage.
 *
 * Scoring formula (0..100, higher is better)
 * ------------------------------------------
 *   fitScore       = 45 * max(0, 1 - |total/budget - 0.85|)   (spend ~85% of budget, keep a cushion)
 *   ratingScore    = 40 * (hotel.rating / 5)                  (hotel rating from the DB, max 40)
 *   coverageScore  = 15 * min(selectedAttractions / 3, 1)     (rewarding a few attractions, max 15)
 *   score          = fitScore + ratingScore + coverageScore
 * All inputs are real values from the database/calculation (hotel.rating,
 * cost totals, attraction counts) — nothing is invented.
 */

export type OptimizerStatus = 'WITHIN_BUDGET' | 'OVER_BUDGET'

export interface OptimizerHotelOption {
  _id: string
  name: string
  pricePerNight: number
  rating: number
  roomsAvailable: number
  amenities: string[]
}

export interface OptimizerAttractionOption {
  _id: string
  name: string
  entryFee: number
  category: string
  rating: number
}

export interface OptimizerBreakdown {
  accommodation: number
  food: number
  attractions: number
  transport: number
  miscellaneous: number
  total: number
}

export interface OptimizerPlan {
  rank: number
  score: number
  hotel: OptimizerHotelOption
  rooms: number
  nights: number
  foodPlan: Pick<FoodPlan, 'id' | 'name' | 'perPersonPerDay'>
  attractions: OptimizerAttractionOption[]
  breakdown: OptimizerBreakdown
  remainingBudget: number
  perPerson: number
  status: OptimizerStatus
  explanation: string
}

export interface OptimizerEngineInput {
  destinationId: string
  startingLocation: string | null
  travelers: number
  days: number
  totalBudget: number
  foodPlan: FoodPlanLevel | null
  transportBudget: number | null
  selectedHotelId: string | null
  selectedAttractionIds: string[]
  preferences: string[]
  hotels: OptimizerHotelOption[]
  attractions: OptimizerAttractionOption[]
  foodPlans: FoodPlan[]
}

export interface OptimizerResult {
  feasible: boolean
  candidatesEvaluated: number
  minTotalCost: number | null
  budgetShortfall: number | null
  message: string | null
  recommendations: OptimizerPlan[]
}

const MAX_HOTELS_CONSIDERED = 10
const MAX_ATTRACTION_BUNDLE_SIZE = 3
const TOP_RECOMMENDATIONS = 3

export interface OptimizerNormalizedRequest {
  destinationId: string
  startingLocation: string | null
  travelers: number
  days: number
  totalBudget: number
  foodPlan: FoodPlanLevel | null
  transportBudget: number | null
  selectedHotelId: string | null
  selectedAttractionIds: string[]
  preferences: string[]
}

/** Validates and cleans the optimizer request body (pure, throws HttpError on bad input). */
export function normalizeOptimizerRequest(raw: Record<string, unknown>): OptimizerNormalizedRequest {
  const destinationId =
    typeof raw.destinationId === 'string' && raw.destinationId.trim() !== ''
      ? raw.destinationId.trim()
      : null
  if (!destinationId) {
    throw new HttpError(400, 'destinationId is required')
  }

  const { travelers, days, totalBudget } = raw
  if (!Number.isInteger(travelers) || (travelers as number) < 1) {
    throw new HttpError(400, 'travelers must be a whole number of at least 1')
  }
  if (!Number.isInteger(days) || (days as number) < 1) {
    throw new HttpError(400, 'days must be a whole number of at least 1')
  }
  if (typeof totalBudget !== 'number' || Number.isNaN(totalBudget) || totalBudget < 0) {
    throw new HttpError(400, 'totalBudget must be a non-negative number')
  }

  const startingLocation =
    typeof raw.startingLocation === 'string' && raw.startingLocation.trim() !== ''
      ? raw.startingLocation.trim()
      : null

  let foodPlan: FoodPlanLevel | null = null
  if (raw.foodPlan !== undefined && raw.foodPlan !== null && raw.foodPlan !== '') {
    if (typeof raw.foodPlan !== 'string') {
      throw new HttpError(400, 'foodPlan must be one of: budget, standard, premium')
    }
    const id = raw.foodPlan.toLowerCase() as FoodPlanLevel
    if (!['budget', 'standard', 'premium'].includes(id)) {
      throw new HttpError(400, 'foodPlan must be one of: budget, standard, premium')
    }
    foodPlan = id
  }

  let transportBudget: number | null = null
  if (raw.transportBudget !== undefined && raw.transportBudget !== null && raw.transportBudget !== '') {
    if (
      typeof raw.transportBudget !== 'number' ||
      Number.isNaN(raw.transportBudget) ||
      raw.transportBudget < 0
    ) {
      throw new HttpError(400, 'transportBudget must be a non-negative number')
    }
    transportBudget = raw.transportBudget
  }

  const selectedHotelId =
    typeof raw.selectedHotelId === 'string' && raw.selectedHotelId.trim() !== ''
      ? raw.selectedHotelId.trim()
      : null

  if (
    raw.selectedAttractionIds !== undefined &&
    !Array.isArray(raw.selectedAttractionIds)
  ) {
    throw new HttpError(400, 'selectedAttractionIds must be an array of ids')
  }
  const selectedAttractionIds = Array.isArray(raw.selectedAttractionIds)
    ? raw.selectedAttractionIds.filter(
        (id): id is string => typeof id === 'string' && id.trim() !== '',
      )
    : []

  const preferences = Array.isArray(raw.preferences)
    ? raw.preferences.filter((value): value is string => typeof value === 'string')
    : []

  return {
    destinationId,
    startingLocation,
    travelers: travelers as number,
    days: days as number,
    totalBudget: totalBudget as number,
    foodPlan,
    transportBudget,
    selectedHotelId,
    selectedAttractionIds,
    preferences,
  }
}

/** Formats a value as Indian Rupees for deterministic explanation strings. */
function inr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

interface Candidate {
  hotel: OptimizerHotelOption
  foodPlan: FoodPlan
  attractions: OptimizerAttractionOption[]
  cost: ReturnType<typeof calculateBudget>
}

/** Deterministic attraction bundles described in the file header. */
function buildAttractionOptions(
  attractions: OptimizerAttractionOption[],
  selectedIds: string[],
  preferences: string[],
): OptimizerAttractionOption[][] {
  if (selectedIds.length > 0) {
    const pinned = attractions.filter((attraction) => selectedIds.includes(attraction._id))
    return [pinned]
  }

  const none: OptimizerAttractionOption[] = []
  if (attractions.length === 0) return [none]

  const preferred = new Set(preferences.map((value) => value.toLowerCase()))
  const sorted = [...attractions].sort((x, y) => {
    const xPreferred = preferred.has(x.category.toLowerCase()) ? 0 : 1
    const yPreferred = preferred.has(y.category.toLowerCase()) ? 0 : 1
    if (xPreferred !== yPreferred) return xPreferred - yPreferred
    if (y.rating !== x.rating) return y.rating - x.rating
    if (x.entryFee !== y.entryFee) return x.entryFee - y.entryFee
    return x.name.localeCompare(y.name)
  })

  const options: OptimizerAttractionOption[][] = [none]
  for (let size = 1; size <= MAX_ATTRACTION_BUNDLE_SIZE && size <= sorted.length; size += 1) {
    options.push(sorted.slice(0, size))
  }
  return options
}

function scoreCandidate(candidate: Candidate, budget: number): number {
  const spendRatio = budget > 0 ? candidate.cost.total / budget : 0
  const fitScore = 45 * Math.max(0, 1 - Math.abs(spendRatio - 0.85))
  const ratingScore = 40 * (candidate.hotel.rating / 5)
  const coverageScore = 15 * Math.min(candidate.attractions.length / MAX_ATTRACTION_BUNDLE_SIZE, 1)
  return Math.round((fitScore + ratingScore + coverageScore) * 100) / 100
}

/** Deterministic explanation generated from the plan's actual values. */
function buildExplanation(
  candidate: Candidate,
  input: OptimizerEngineInput,
  remaining: number,
): string {
  const rooms = assignRooms(input.travelers)
  const attractionNote =
    input.selectedAttractionIds.length > 0
      ? `${candidate.attractions.length} selected attraction(s)`
      : `${candidate.attractions.length} attraction(s)`
  const spendNote =
    remaining > 0
      ? `leaving ${inr(remaining)}`
      : remaining === 0
        ? 'spending the full budget'
        : `running ${inr(Math.abs(remaining))} over`
  return `Fits within your budget: ${candidate.hotel.name} (rated ${candidate.hotel.rating.toFixed(1)}), ${candidate.foodPlan.name} food, ${rooms} room(s), ${attractionNote} — ${spendNote}.`
}

function toPlan(candidate: Candidate, score: number, rank: number, input: OptimizerEngineInput): OptimizerPlan {
  const remaining = candidate.cost.remaining
  return {
    rank,
    score,
    hotel: candidate.hotel,
    rooms: assignRooms(input.travelers),
    nights: calculateNights(input.days),
    foodPlan: {
      id: candidate.foodPlan.id,
      name: candidate.foodPlan.name,
      perPersonPerDay: candidate.foodPlan.perPersonPerDay,
    },
    attractions: candidate.attractions,
    breakdown: {
      accommodation: candidate.cost.breakdown.accommodation,
      food: candidate.cost.breakdown.food,
      attractions: candidate.cost.breakdown.attractions,
      transport: candidate.cost.breakdown.transport,
      miscellaneous: candidate.cost.breakdown.miscellaneous,
      total: candidate.cost.total,
    },
    remainingBudget: remaining,
    perPerson: candidate.cost.perPerson,
    status: remaining >= 0 ? 'WITHIN_BUDGET' : 'OVER_BUDGET',
    explanation: buildExplanation(candidate, input, remaining),
  }
}

/**
 * Evaluates all candidate combinations in memory using the Phase 3 budget
 * rules and returns the top feasible plans (or a no-feasible summary).
 */
export function generateOptimizerRecommendations(input: OptimizerEngineInput): OptimizerResult {
  const rooms = assignRooms(input.travelers)

  let consideredHotels = input.hotels.filter((hotel) => hotel.roomsAvailable >= rooms)
  if (input.selectedHotelId) {
    consideredHotels = consideredHotels.filter((hotel) => hotel._id === input.selectedHotelId)
  }
  consideredHotels = [...consideredHotels]
    .sort(
      (x, y) => x.pricePerNight - y.pricePerNight || x.name.localeCompare(y.name),
    )
    .slice(0, MAX_HOTELS_CONSIDERED)

  const foodPlansToEvaluate = input.foodPlan
    ? input.foodPlans.filter((plan) => plan.id === input.foodPlan)
    : input.foodPlans

  const attractionOptions = buildAttractionOptions(
    input.attractions,
    input.selectedAttractionIds,
    input.preferences,
  )

  const transportBudget = input.transportBudget ?? DEFAULT_TRANSPORT_BUDGET

  const candidates: Candidate[] = []
  for (const hotel of consideredHotels) {
    for (const foodPlan of foodPlansToEvaluate) {
      for (const attractions of attractionOptions) {
        const cost = calculateBudget({
          travelers: input.travelers,
          days: input.days,
          budget: input.totalBudget,
          hotelPricePerNight: hotel.pricePerNight,
          foodPlan: { perPersonPerDay: foodPlan.perPersonPerDay },
          attractionEntryFees: attractions.map((attraction) => attraction.entryFee),
          transportBudget,
          miscellaneousPercentage: DEFAULT_MISCELLANEOUS_PERCENTAGE,
        })
        candidates.push({ hotel, foodPlan, attractions, cost })
      }
    }
  }

  const minTotalCost =
    candidates.length > 0 ? Math.min(...candidates.map((candidate) => candidate.cost.total)) : null

  const feasible = candidates.filter((candidate) => candidate.cost.remaining >= 0)

  let message: string | null = null
  let budgetShortfall: number | null = null

  if (consideredHotels.length === 0) {
    message =
      input.hotels.length === 0
        ? 'No hotels available for this destination.'
        : `No hotel can accommodate ${input.travelers} traveler(s) — ${rooms} room(s) are needed.`
  } else if (feasible.length === 0) {
    budgetShortfall = minTotalCost != null ? Math.max(0, minTotalCost - input.totalBudget) : null
    message =
      minTotalCost != null
        ? `No feasible plan found within your budget. The cheapest option costs ${inr(minTotalCost)}, ${inr(budgetShortfall ?? 0)} over your budget.`
        : 'No feasible plan found within your budget.'
  }

  let recommendations: OptimizerPlan[] = []
  if (feasible.length > 0) {
    const ranked = feasible
      .map((candidate) => ({ candidate, score: scoreCandidate(candidate, input.totalBudget) }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score
        if (a.candidate.cost.total !== b.candidate.cost.total) {
          return a.candidate.cost.total - b.candidate.cost.total
        }
        if (a.candidate.hotel.rating !== b.candidate.hotel.rating) {
          return b.candidate.hotel.rating - a.candidate.hotel.rating
        }
        if (a.candidate.hotel._id !== b.candidate.hotel._id) {
          return a.candidate.hotel._id.localeCompare(b.candidate.hotel._id)
        }
        if (a.candidate.foodPlan.id !== b.candidate.foodPlan.id) {
          return a.candidate.foodPlan.id.localeCompare(b.candidate.foodPlan.id)
        }
        return a.candidate.attractions
          .map((attraction) => attraction._id)
          .join(',')
          .localeCompare(b.candidate.attractions.map((attraction) => attraction._id).join(','))
      })
      .slice(0, TOP_RECOMMENDATIONS)

    recommendations = ranked.map(({ candidate, score }, index) =>
      toPlan(candidate, score, index + 1, input),
    )
  }

  return {
    feasible: feasible.length > 0,
    candidatesEvaluated: candidates.length,
    minTotalCost,
    budgetShortfall,
    message,
    recommendations,
  }
}