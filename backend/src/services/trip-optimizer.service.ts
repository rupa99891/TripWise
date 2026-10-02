import { Types } from 'mongoose'
import { FOOD_PLANS, type FoodPlanLevel } from '../config/budget.js'
import {
  AttractionModel,
  DestinationModel,
  HotelModel,
  type Attraction,
  type Hotel,
} from '../models/index.js'
import { HttpError } from '../utils/http-error.js'
import { deduplicateIds } from './budget-calculator.js'
import {
  generateOptimizerRecommendations,
  normalizeOptimizerRequest,
  type OptimizerAttractionOption,
  type OptimizerHotelOption,
  type OptimizerPlan,
} from './trip-optimizer.calculator.js'

export interface OptimizerSummary {
  feasible: boolean
  candidatesEvaluated: number
  minTotalCost: number | null
  budgetShortfall: number | null
  message: string | null
}

export interface OptimizerInputSummary {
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

export interface OptimizerResponse {
  input: OptimizerInputSummary
  summary: OptimizerSummary
  recommendations: OptimizerPlan[]
}

/** Maps a persisted hotel document to the lean option shape the engine uses. */
function toHotelOption(hotel: Hotel): OptimizerHotelOption {
  // Mongoose v9 hides the document id on the inferred schema type; the
  // runtime document does carry it, hence the adapter cast at the boundary.
  const documentId = (hotel as unknown as { _id: Types.ObjectId })._id
  return {
    _id: String(documentId),
    name: hotel.name,
    pricePerNight: hotel.pricePerNight,
    rating: hotel.rating,
    roomsAvailable: hotel.roomsAvailable,
    amenities: hotel.amenities,
  }
}

/** Maps a persisted attraction document to the lean option shape the engine uses. */
function toAttractionOption(attraction: Attraction): OptimizerAttractionOption {
  const documentId = (attraction as unknown as { _id: Types.ObjectId })._id
  return {
    _id: String(documentId),
    name: attraction.name,
    entryFee: attraction.entryFee,
    category: attraction.category,
    rating: attraction.rating,
  }
}

/**
 * Optimizes a trip request against the destination's hotels and attractions
 * using the deterministic rule-based engine, then echoes the validated
 * request back alongside a summary and the top recommendations.
 */
export async function optimizeTrip(body: unknown): Promise<OptimizerResponse> {
  const input = normalizeOptimizerRequest((body ?? {}) as Record<string, unknown>)

  if (!Types.ObjectId.isValid(input.destinationId)) {
    throw new HttpError(400, `Invalid destination id: ${input.destinationId}`)
  }
  const destination = await DestinationModel.findById(input.destinationId)
  if (!destination) {
    throw new HttpError(404, 'Destination not found')
  }

  // Mongoose v9 hides its QueryFilter type; the string filter object is
  // structurally compatible, hence the adapter casts at the boundary.
  const [hotels, attractions] = await Promise.all([
    HotelModel.find({ destination: input.destinationId } as unknown as never),
    AttractionModel.find({ destination: input.destinationId } as unknown as never),
  ])

  const hotelOptions = hotels.map(toHotelOption)
  const attractionOptions = attractions.map(toAttractionOption)

  if (input.selectedHotelId) {
    if (!Types.ObjectId.isValid(input.selectedHotelId)) {
      throw new HttpError(400, `Invalid selected hotel id: ${input.selectedHotelId}`)
    }
    const belongsToDestination = hotelOptions.some(
      (hotel) => hotel._id === input.selectedHotelId,
    )
    if (!belongsToDestination) {
      const selected = await HotelModel.findById(input.selectedHotelId)
      if (!selected) {
        throw new HttpError(404, `Selected hotel not found: ${input.selectedHotelId}`)
      }
      throw new HttpError(400, 'Selected hotel does not belong to this destination')
    }
  }

  const selectedAttractionIds = deduplicateIds(input.selectedAttractionIds)
  if (selectedAttractionIds.length > 0) {
    if (selectedAttractionIds.some((id) => !Types.ObjectId.isValid(id))) {
      throw new HttpError(400, 'selectedAttractionIds must contain valid attraction ids')
    }
    const knownIds = new Set(attractionOptions.map((attraction) => attraction._id))
    const unknown = selectedAttractionIds.filter((id) => !knownIds.has(id))
    if (unknown.length > 0) {
      throw new HttpError(400, 'One or more selected attractions do not belong to this destination')
    }
  }

  const result = generateOptimizerRecommendations({
    destinationId: input.destinationId,
    startingLocation: input.startingLocation,
    travelers: input.travelers,
    days: input.days,
    totalBudget: input.totalBudget,
    foodPlan: input.foodPlan,
    transportBudget: input.transportBudget,
    selectedHotelId: input.selectedHotelId,
    selectedAttractionIds,
    preferences: input.preferences,
    hotels: hotelOptions,
    attractions: attractionOptions,
    foodPlans: FOOD_PLANS,
  })

  return {
    input: {
      destinationId: input.destinationId,
      startingLocation: input.startingLocation,
      travelers: input.travelers,
      days: input.days,
      totalBudget: input.totalBudget,
      foodPlan: input.foodPlan,
      transportBudget: input.transportBudget,
      selectedHotelId: input.selectedHotelId,
      selectedAttractionIds,
      preferences: input.preferences,
    },
    summary: {
      feasible: result.feasible,
      candidatesEvaluated: result.candidatesEvaluated,
      minTotalCost: result.minTotalCost,
      budgetShortfall: result.budgetShortfall,
      message: result.message,
    },
    recommendations: result.recommendations,
  }
}