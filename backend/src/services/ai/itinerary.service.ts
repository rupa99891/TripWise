import { Types } from 'mongoose'
import {
  AttractionModel,
  DestinationModel,
  HotelModel,
  RestaurantModel,
  TripModel,
} from '../../models/index.js'
import { getFoodPlan } from '../../config/budget.js'
import { HttpError } from '../../utils/http-error.js'
import { logger } from '../../utils/logger.js'
import {
  assignRooms,
  calculateNights,
  deduplicateIds,
  normalizeFoodPlan,
} from '../budget-calculator.js'
import { createAIService } from './ai.service.js'
import {
  AIServiceError,
  type AIService,
  type GeneratedItinerary,
  type ResolvedTripData,
  type VerifiedAttraction,
  type VerifiedDestination,
  type VerifiedFoodPlan,
  type VerifiedHotel,
  type VerifiedRestaurant,
  type VerifiedTripCore,
} from './ai.types.js'
import {
  buildItineraryContext,
  buildItineraryPrompt,
  normalizeItineraryRequest,
  parseAndValidateItinerary,
  type NormalizedItineraryRequest,
} from './itinerary.context.js'

export interface GenerateItineraryResponse extends GeneratedItinerary {
  tripId: string
}

/**
 * Loads every piece of verified trip data this feature depends on. All
 * validation happens here so the AI can only ever see facts.
 */
async function loadVerifiedTripData(tripId: string): Promise<ResolvedTripData> {
  if (!Types.ObjectId.isValid(tripId)) {
    throw new HttpError(400, 'Invalid trip id.')
  }

  const trip = await TripModel.findById(tripId)
  if (!trip) {
    throw new HttpError(404, 'Trip not found.')
  }

  const destinationId = String(trip.destination as unknown as never)
  if (!destinationId) {
    throw new HttpError(400, 'This trip has no destination and cannot be planned.')
  }

  const travelers = trip.travelers as number
  const days = trip.days as number
  const assumptions: string[] = []

  const verifiedTrip: VerifiedTripCore = {
    id: tripId,
    startingLocation: typeof trip.startingLocation === 'string' ? (trip.startingLocation as string) : null,
    travelers,
    days,
    totalBudget: trip.budget as number,
    preferences: Array.isArray(trip.preferences) ? (trip.preferences as string[]) : [],
  }

  const destinationDoc = await DestinationModel.findById(destinationId)
  if (!destinationDoc) {
    throw new HttpError(404, 'Destination not found for this trip.')
  }
  const destination: VerifiedDestination = {
    id: String(destinationDoc._id as unknown as never),
    name: destinationDoc.name as string,
    city: destinationDoc.city as string,
    country: destinationDoc.country as string,
    category: destinationDoc.category as string,
    description: destinationDoc.description as string,
  }

  let hotel: VerifiedHotel | null = null
  if (trip.selectedHotel != null) {
    const hotelId = String(trip.selectedHotel as unknown as never)
    if (!Types.ObjectId.isValid(hotelId)) {
      throw new HttpError(400, 'Selected hotel on this trip is invalid.')
    }
    const hotelDoc = await HotelModel.findById(hotelId)
    if (!hotelDoc) {
      throw new HttpError(404, 'Selected hotel for this trip was not found.')
    }
    if (String(hotelDoc.destination as unknown as never) !== destination.id) {
      throw new HttpError(400, 'Selected hotel does not belong to the trip destination.')
    }
    hotel = {
      id: String(hotelDoc._id as unknown as never),
      name: hotelDoc.name as string,
      pricePerNight: hotelDoc.pricePerNight as number,
      rating: hotelDoc.rating as number,
      rooms: assignRooms(travelers),
      nights: calculateNights(days),
    }
  }

  const rawAttractionIds = Array.isArray(trip.selectedAttractions)
    ? (trip.selectedAttractions as unknown[]).map((id) => String(id as unknown as never)).filter(
        (id) => id !== '',
      )
    : []
  const attractionIds = deduplicateIds(rawAttractionIds)
  for (const id of attractionIds) {
    if (!Types.ObjectId.isValid(id)) {
      throw new HttpError(400, `Invalid attraction id "${id}" on this trip.`)
    }
  }
  let attractions: VerifiedAttraction[] = []
  if (attractionIds.length > 0) {
    const docs = await AttractionModel.find({ _id: { $in: attractionIds } })
    const missing = attractionIds.filter(
      (id) => !docs.some((doc) => String(doc._id as unknown as never) === id),
    )
    if (missing.length > 0) {
      throw new HttpError(404, 'One or more selected attractions for this trip were not found.')
    }
    for (const doc of docs) {
      if (String(doc.destination as unknown as never) !== destination.id) {
        throw new HttpError(400, 'A selected attraction does not belong to the trip destination.')
      }
    }
    attractions = docs.map((doc) => ({
      id: String(doc._id as unknown as never),
      name: doc.name as string,
      description: doc.description as string,
      entryFee: doc.entryFee as number,
    }))
  }

  const restaurantDocs = await RestaurantModel.find({ destination: destinationId })
    .sort({ rating: -1 })
    .limit(8)
  const restaurants: VerifiedRestaurant[] = restaurantDocs.map((doc) => ({
    id: String(doc._id as unknown as never),
    name: doc.name as string,
    description: doc.description as string,
  }))

  const foodPlan = resolveFoodPlan(trip.foodPlan, assumptions)

  assumptions.push('A default transport budget (Rs. 3,000) is included in the plan.')

  return { trip: verifiedTrip, destination, hotel, foodPlan, attractions, restaurants, assumptions }
}

function resolveFoodPlan(value: unknown, assumptions: string[]): VerifiedFoodPlan {
  const level = normalizeFoodPlan(value)
  if (value === undefined || value === null || value === '') {
    assumptions.push(
      'No food plan was set on this trip, so the standard plan was assumed for budgeting.',
    )
  }
  const plan = getFoodPlan(level)
  return { name: plan.name, perPersonPerDay: plan.perPersonPerDay }
}

/**
 * Persists the validated itinerary on the trip and keeps the legacy
 * lightweight `itinerary` array in sync for older consumers.
 */
export async function defaultPersistItinerary(
  tripId: string,
  output: GeneratedItinerary,
): Promise<void> {
  const legacyDays = output.itinerary.map((day) => ({
    day: day.day,
    title: day.title,
    activities: [day.morning.activity, day.afternoon.activity, day.evening.activity].filter(
      (text) => text !== '',
    ),
  }))
  await TripModel.updateOne(
    { _id: tripId } as unknown as never,
    { $set: { generatedItinerary: output, itinerary: legacyDays } } as unknown as never,
  )
}

export interface GenerateItineraryDeps {
  aiService?: AIService
  loadVerifiedTripData?: (tripId: string) => Promise<ResolvedTripData>
  persistItinerary?: (tripId: string, output: GeneratedItinerary) => Promise<void>
}

/**
 * Main Phase 6 flow: validate tripId -> resolve verified data -> build the
 * context + prompt -> ask the provider for structured JSON -> validate the
 * output -> persist it. Every non-request error surfaces as a friendly HttpError.
 */
export async function generateItinerary(
  body: unknown,
  deps: GenerateItineraryDeps = {},
): Promise<GenerateItineraryResponse> {
  const aiService = deps.aiService ?? createAIService()
  if (!aiService.isConfigured()) {
    throw new HttpError(503, 'AI itinerary generation is not configured.')
  }

  const request: NormalizedItineraryRequest = normalizeItineraryRequest(
    (body ?? {}) as Record<string, unknown>,
  )
  const loadTripData = deps.loadVerifiedTripData ?? loadVerifiedTripData
  const persist = deps.persistItinerary ?? defaultPersistItinerary

  const data = await loadTripData(request.tripId)
  const context = buildItineraryContext(data, request.preferences)
  const { system, user } = buildItineraryPrompt(context)

  let raw: string
  try {
    raw = await aiService.complete({
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0.4,
      jsonMode: true,
    })
  } catch (error) {
    throw mapProviderError(error)
  }

  let output: GeneratedItinerary
  try {
    output = parseAndValidateItinerary(raw, data)
  } catch (error) {
    throw mapProviderError(error)
  }

  await persist(request.tripId, output)

  return { tripId: request.tripId, ...output }
}

function mapProviderError(error: unknown): HttpError {
  if (error instanceof HttpError) {
    return error
  }
  if (error instanceof AIServiceError) {
    logger.error('AI provider failure', { code: error.code, message: error.message })
    switch (error.code) {
      case 'not-configured':
        return new HttpError(503, 'AI itinerary generation is not configured.')
      case 'timeout':
        return new HttpError(502, 'The AI provider took too long to respond. Please try again.')
      case 'invalid-json':
      case 'invalid-output':
        return new HttpError(502, 'The AI returned an invalid itinerary structure. Please try again.')
      default:
        return new HttpError(502, 'The AI provider could not generate an itinerary. Please try again.')
    }
  }
  logger.error('AI provider failure (unexpected error)', error)
  return new HttpError(502, 'The AI provider could not generate an itinerary. Please try again.')
}