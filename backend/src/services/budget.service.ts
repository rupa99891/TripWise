import { Types } from 'mongoose'
import { FOOD_PLANS, getFoodPlan, type FoodPlanLevel } from '../config/budget.js'
import { AttractionModel, HotelModel } from '../models/index.js'
import { HttpError } from '../utils/http-error.js'
import {
  assignRooms,
  calculateBudget,
  deduplicateIds,
  normalizeBudgetRequest,
  type BudgetBreakdown,
} from './budget-calculator.js'

export interface BudgetCalculationResponse {
  budget: number
  travelers: number
  days: number
  nights: number
  rooms: number
  foodPlan: FoodPlanLevel
  dailyFoodCostPerPerson: number
  hotelId: string | null
  attractionIds: string[]
  breakdown: BudgetBreakdown
  subtotal: number
  total: number
  remaining: number
  perPerson: number
}

export interface BudgetConfigResponse {
  foodPlans: typeof FOOD_PLANS
  defaultTransportBudget: number
  defaultMiscellaneousPercentage: number
}

/** Static planning configuration exposed to the frontend. */
export function getBudgetConfig(): BudgetConfigResponse {
  return {
    foodPlans: FOOD_PLANS,
    defaultTransportBudget: 3000,
    defaultMiscellaneousPercentage: 10,
  }
}

/**
 * Validates the request, resolves the selected hotel and attractions and
 * returns a full estimated-cost breakdown.
 */
export async function calculateTripBudget(body: unknown): Promise<BudgetCalculationResponse> {
  const input = normalizeBudgetRequest((body ?? {}) as Record<string, unknown>)
  const rooms = assignRooms(input.travelers)

  let hotel = null
  if (input.hotelId) {
    if (!Types.ObjectId.isValid(input.hotelId)) {
      throw new HttpError(400, `Invalid hotel id: ${input.hotelId}`)
    }
    hotel = await HotelModel.findById(input.hotelId)
    if (!hotel) {
      throw new HttpError(404, 'Hotel not found')
    }
    if (hotel.roomsAvailable < rooms) {
      throw new HttpError(
        400,
        `Selected hotel has only ${hotel.roomsAvailable} rooms available, but ${rooms} rooms are required for ${input.travelers} travelers`,
      )
    }
  }

  const attractionIds = deduplicateIds(input.attractionIds)
  const attractionEntryFees: number[] = []
  if (attractionIds.length > 0) {
    for (const id of attractionIds) {
      if (!Types.ObjectId.isValid(id)) {
        throw new HttpError(400, `Invalid attraction id: ${id}`)
      }
    }
    // Mongoose v9 hides its QueryFilter type; the filter interface is
    // structurally compatible, hence the adapter cast at the boundary.
    const found = await AttractionModel.find({ _id: { $in: attractionIds } } as unknown as never)
    if (found.length !== attractionIds.length) {
      throw new HttpError(404, 'One or more selected attractions were not found')
    }
    attractionEntryFees.push(...found.map((attraction) => attraction.entryFee))
  }

  const foodPlan = getFoodPlan(input.foodPlan)
  const result = calculateBudget({
    travelers: input.travelers,
    days: input.days,
    budget: input.budget,
    hotelPricePerNight: hotel?.pricePerNight ?? null,
    foodPlan: { perPersonPerDay: foodPlan.perPersonPerDay },
    attractionEntryFees,
    transportBudget: input.transportBudget,
    miscellaneousPercentage: input.miscellaneousPercentage,
  })

  return {
    budget: input.budget,
    travelers: input.travelers,
    days: input.days,
    nights: result.nights,
    rooms: result.rooms,
    foodPlan: foodPlan.id,
    dailyFoodCostPerPerson: foodPlan.perPersonPerDay,
    hotelId: input.hotelId,
    attractionIds,
    breakdown: result.breakdown,
    subtotal: result.subtotal,
    total: result.total,
    remaining: result.remaining,
    perPerson: result.perPerson,
  }
}