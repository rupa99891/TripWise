/**
 * Shared types for the Phase 6 AI itinerary generator.
 *
 * "Verified" shapes are built exclusively from the TripWise database; the AI
 * receives them as facts and is never allowed to invent alternatives.
 */

export interface VerifiedTripCore {
  id: string
  startingLocation: string | null
  travelers: number
  days: number
  totalBudget: number
  preferences: string[]
}

export interface VerifiedDestination {
  id: string
  name: string
  city: string
  country: string
  category: string
  description: string
}

export interface VerifiedHotel {
  id: string
  name: string
  pricePerNight: number
  rating: number
  rooms: number
  nights: number
}

export interface VerifiedFoodPlan {
  name: string
  perPersonPerDay: number
}

export interface VerifiedAttraction {
  id: string
  name: string
  description: string
  entryFee: number
}

export interface VerifiedRestaurant {
  id: string
  name: string
  description: string
}

/** Everything needed to plan a trip, resolved and validated server-side. */
export interface ResolvedTripData {
  trip: VerifiedTripCore
  destination: VerifiedDestination | null
  hotel: VerifiedHotel | null
  foodPlan: VerifiedFoodPlan
  attractions: VerifiedAttraction[]
  restaurants: VerifiedRestaurant[]
  /** Server-side notes about values that had to be assumed. */
  assumptions: string[]
}

export type ItineraryPace = 'relaxed' | 'balanced' | 'active'

export interface ItineraryPreferences {
  interests: string[]
  pace: ItineraryPace | null
  foodPreference: string | null
  specialRequests: string | null
}

export interface ItineraryBudget {
  accommodation: number
  food: number
  attractions: number
  transport: number
  miscellaneous: number
  total: number
  remaining: number
}

export interface ItineraryContext {
  destination: VerifiedDestination | null
  trip: {
    travelers: number
    days: number
    totalBudget: number
    startingLocation: string | null
  }
  hotel: VerifiedHotel | null
  foodPlan: VerifiedFoodPlan
  attractions: VerifiedAttraction[]
  restaurants: VerifiedRestaurant[]
  budget: ItineraryBudget
  preferences: ItineraryPreferences
}

// --- Structured output -------------------------------------------------------

export interface ItinerarySession {
  activity: string
  description: string
  attractionId?: string
}

export interface ItineraryMeals {
  breakfast?: string
  lunch?: string
  dinner?: string
}

export interface ItineraryDayOutput {
  day: number
  title: string
  morning: ItinerarySession
  afternoon: ItinerarySession
  evening: ItinerarySession
  meals: ItineraryMeals
  stay: { hotel?: string }
  notes: string[]
}

export interface ItinerarySummary {
  destination: string
  travelers: number
  days: number
}

/** The validated, persistable itinerary structure. */
export interface GeneratedItinerary {
  tripSummary: ItinerarySummary
  itinerary: ItineraryDayOutput[]
  tips: string[]
  assumptions: string[]
}

// --- Provider abstraction ----------------------------------------------------

export type AIServiceErrorCode =
  | 'not-configured'
  | 'provider'
  | 'timeout'
  | 'network'
  | 'invalid-json'
  | 'invalid-output'

export class AIServiceError extends Error {
  readonly code: AIServiceErrorCode

  constructor(code: AIServiceErrorCode, message: string) {
    super(message)
    this.name = 'AIServiceError'
    this.code = code
  }
}

export interface AICompletionMessage {
  role: 'system' | 'user'
  content: string
}

export interface AICompleteParams {
  messages: AICompletionMessage[]
  temperature?: number
  /** When true the provider is asked for a JSON object response. */
  jsonMode?: boolean
}

/** Provider-agnostic interface. Swap in other providers behind this contract. */
export interface AIService {
  isConfigured(): boolean
  complete(params: AICompleteParams): Promise<string>
}