import {
  DEFAULT_MISCELLANEOUS_PERCENTAGE,
  DEFAULT_TRANSPORT_BUDGET,
} from '../../config/budget.js'
import { calculateBudget } from '../budget-calculator.js'
import { HttpError } from '../../utils/http-error.js'
import {
  AIServiceError,
  type GeneratedItinerary,
  type ItineraryContext,
  type ItineraryDayOutput,
  type ItineraryMeals,
  type ItineraryPace,
  type ItineraryPreferences,
  type ItinerarySession,
  type ResolvedTripData,
  type VerifiedHotel,
} from './ai.types.js'

// --- Request normalization ---------------------------------------------------

export interface NormalizedItineraryRequest {
  tripId: string
  preferences: ItineraryPreferences
}

const PACE_VALUES: ItineraryPace[] = ['relaxed', 'balanced', 'active']

/**
 * Validates the raw request body. tripId is required; every preference is
 * optional and type-checked. Throws HttpError(400) on bad input.
 */
export function normalizeItineraryRequest(raw: Record<string, unknown>): NormalizedItineraryRequest {
  const tripId = typeof raw.tripId === 'string' && raw.tripId.trim() !== '' ? raw.tripId.trim() : null
  if (!tripId) {
    throw new HttpError(400, 'tripId is required')
  }

  const prefs: Record<string, unknown> =
    raw.preferences != null && typeof raw.preferences === 'object' && !Array.isArray(raw.preferences)
      ? (raw.preferences as Record<string, unknown>)
      : {}

  const interests = Array.isArray(prefs.interests)
    ? prefs.interests.filter((value): value is string => typeof value === 'string' && value.trim() !== '')
    : []

  let pace: ItineraryPace | null = null
  if (prefs.pace !== undefined && prefs.pace !== null && prefs.pace !== '') {
    if (typeof prefs.pace !== 'string' || !PACE_VALUES.includes(prefs.pace as ItineraryPace)) {
      throw new HttpError(400, 'pace must be one of: relaxed, balanced, active')
    }
    pace = prefs.pace as ItineraryPace
  }

  const foodPreference =
    typeof prefs.foodPreference === 'string' && prefs.foodPreference.trim() !== ''
      ? prefs.foodPreference.trim()
      : null
  const specialRequests =
    typeof prefs.specialRequests === 'string' && prefs.specialRequests.trim() !== ''
      ? prefs.specialRequests.trim()
      : null

  return { tripId, preferences: { interests, pace, foodPreference, specialRequests } }
}

// --- Verified context ---------------------------------------------------------

/**
 * Builds the fact-only context sent to the AI. The budget is always recomputed
 * server-side from the database values so the AI can never influence pricing.
 */
export function buildItineraryContext(
  data: ResolvedTripData,
  preferences: ItineraryPreferences,
): ItineraryContext {
  const calculation = calculateBudget({
    travelers: data.trip.travelers,
    days: data.trip.days,
    budget: data.trip.totalBudget,
    hotelPricePerNight: data.hotel?.pricePerNight ?? null,
    foodPlan: { perPersonPerDay: data.foodPlan.perPersonPerDay },
    attractionEntryFees: data.attractions.map((attraction) => attraction.entryFee),
    transportBudget: DEFAULT_TRANSPORT_BUDGET,
    miscellaneousPercentage: DEFAULT_MISCELLANEOUS_PERCENTAGE,
  })
  const breakdown = calculation.breakdown

  return {
    destination: data.destination,
    trip: {
      travelers: data.trip.travelers,
      days: data.trip.days,
      totalBudget: data.trip.totalBudget,
      startingLocation: data.trip.startingLocation,
    },
    hotel: data.hotel,
    foodPlan: data.foodPlan,
    attractions: data.attractions,
    restaurants: data.restaurants,
    budget: {
      accommodation: breakdown.accommodation,
      food: breakdown.food,
      attractions: breakdown.attractions,
      transport: breakdown.transport,
      miscellaneous: breakdown.miscellaneous,
      total: calculation.total,
      remaining: calculation.remaining,
    },
    preferences,
  }
}

// --- Prompt construction -----------------------------------------------------

/**
 * Builds the system + user prompt. The system prompt hard-separates VERIFIED
 * FACTS (must be used) from USER PREFERENCES (guidance only) and forbids
 * inventing anything not present in the verified context.
 */
export function buildItineraryPrompt(context: ItineraryContext): { system: string; user: string } {
  const dayCount = context.trip.days

  const system = [
    'You are a travel itinerary planner. You plan trips ONLY from the verified facts you are given.',
    '',
    'VERIFIED FACTS (never question, never replace, never invent alternatives):',
    '- The destination, trip size, trip length, starting location, selected hotel, food plan, verified attractions, verified restaurants, and the server-computed budget.',
    '- Attractions may ONLY be referenced by their exact "id" from the "attractions" list.',
    '- Restaurants may ONLY be mentioned by their exact "name" from the "restaurants" list.',
    '',
    'HARD RULES:',
    '1. Never invent prices, fees, ratings, distances, travel times, opening hours, or availability.',
    '2. Never invent attraction names or restaurant names. If the verified list has nothing for a slot, plan a light, generic activity and say so in assumptions.',
    '3. Do NOT create more or fewer itinerary days than the trip length. A 1-day trip has exactly 1 day; a 3-day trip has exactly 3 days.',
    '4. Stop each day in the verified hotel. Never suggest changing the hotel.',
    '5. The budget is fixed. Never suggest budget-affecting upgrades.',
    '6. The pace, interests, food preference, and special requests are USER PREFERENCES: use them to arrange the itinerary, but never let them override verified facts.',
    '7. When information is unavailable or a preference cannot be planned from verified facts, note it in assumptions instead of inventing it.',
    '8. Respond with ONLY valid JSON matching the schema in the user message. No markdown, no commentary.',
  ].join('\n')

  const user = [
    'Plan a personalized day-wise itinerary for this trip.',
    '',
    'VERIFIED FACTS (JSON):',
    JSON.stringify(context, null, 2),
    '',
    `The trip is ${dayCount} day(s) long. Produce EXACTLY ${dayCount} day object(s) in "itinerary".`,
    '',
    'OUTPUT SCHEMA:',
    [
      '{',
      '  "tripSummary": { "destination": string, "travelers": number, "days": number },',
      '  "itinerary": [',
      '    {',
      '      "day": number,',
      '      "title": string,',
      '      "morning":   { "activity": string, "description": string, "attractionId"?: string },',
      '      "afternoon": { "activity": string, "description": string, "attractionId"?: string },',
      '      "evening":   { "activity": string, "description": string, "attractionId"?: string },',
      '      "meals": { "breakfast"?: string, "lunch"?: string, "dinner"?: string },',
      '      "stay": { "hotel"?: string },',
      '      "notes": string[]',
      '    }',
      '  ],',
      '  "tips": string[],',
      '  "assumptions": string[]',
      '}',
    ].join('\n'),
    '',
    'Only attraction ids that exist in the VERIFIED attractions list are allowed. Only restaurant names that exist in the VERIFIED restaurants list are allowed.',
  ].join('\n')

  return { system, user }
}

// --- Output parsing + validation ---------------------------------------------

function parseJsonPayload(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        // fall through to a unified invalid-json error
      }
    }
    throw new AIServiceError('invalid-json', 'AI response could not be parsed as JSON.')
  }
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    .map((item) => item.trim())
}

function asRecord(value: unknown): Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function sanitizeSession(
  value: unknown,
  knownAttractions: Set<string>,
  notes: string[],
): ItinerarySession {
  const record = asRecord(value)
  const activity = typeof record.activity === 'string' ? record.activity.trim() : ''
  const description = typeof record.description === 'string' ? record.description.trim() : ''
  let attractionId: string | undefined
  if (typeof record.attractionId === 'string' && record.attractionId.trim() !== '') {
    const candidate = record.attractionId.trim()
    if (knownAttractions.has(candidate)) {
      attractionId = candidate
    } else {
      notes.push('A referenced attraction was not in the verified list and was removed.')
    }
  }
  return { activity, description, ...(attractionId ? { attractionId } : {}) }
}

function sanitizeMealText(value: unknown, knownRestaurants: Set<string>, notes: string[]): string | null {
  if (value == null) return null
  if (typeof value === 'string') {
    const text = value.trim()
    return text !== '' ? text : null
  }
  const record = asRecord(value)
  if (typeof record.restaurantId === 'string' && record.restaurantId.trim() !== '') {
    if (!knownRestaurants.has(record.restaurantId.trim())) {
      notes.push('A referenced restaurant was not in the verified list and was removed.')
    }
  }
  const text = typeof record.text === 'string' ? record.text.trim() : ''
  return text !== '' ? text : null
}

function sanitizeMeals(value: unknown, knownRestaurants: Set<string>, notes: string[]): ItineraryMeals {
  const record = asRecord(value)
  const meals: ItineraryMeals = {}
  for (const key of ['breakfast', 'lunch', 'dinner'] as const) {
    const text = sanitizeMealText(record[key], knownRestaurants, notes)
    if (text) meals[key] = text
  }
  return meals
}

function sanitizeStay(value: unknown, hotel: VerifiedHotel | null): { hotel?: string } {
  if (hotel) return { hotel: hotel.name }
  const record = asRecord(value)
  const hotelName = typeof record.hotel === 'string' && record.hotel.trim() !== '' ? record.hotel.trim() : undefined
  return hotelName ? { hotel: hotelName } : {}
}

function normalizeItineraryDay(
  item: unknown,
  dayNumber: number,
  knownAttractions: Set<string>,
  knownRestaurants: Set<string>,
  hotel: VerifiedHotel | null,
  notes: string[],
): ItineraryDayOutput {
  const record = asRecord(item)
  const title = typeof record.title === 'string' && record.title.trim() !== '' ? record.title.trim() : ''
  return {
    day: dayNumber,
    title,
    morning: sanitizeSession(record.morning, knownAttractions, notes),
    afternoon: sanitizeSession(record.afternoon, knownAttractions, notes),
    evening: sanitizeSession(record.evening, knownAttractions, notes),
    meals: sanitizeMeals(record.meals, knownRestaurants, notes),
    stay: sanitizeStay(record.stay, hotel),
    notes: sanitizeStringArray(record.notes),
  }
}

/**
 * Parses the AI text response, enforces the exact day count, strips any
 * attraction/restaurant reference that is not backed by verified data, fixes
 * the hotel reference to the verified hotel, and merges in server-side
 * assumptions. Throws AIServiceError on unusable output.
 */
export function parseAndValidateItinerary(raw: string, data: ResolvedTripData): GeneratedItinerary {
  const parsed = parseJsonPayload(raw)
  const record = asRecord(parsed)
  if (!Array.isArray(record.itinerary)) {
    throw new AIServiceError('invalid-output', 'AI response is missing the "itinerary" array.')
  }

  const dayCount = data.trip.days
  if (record.itinerary.length !== dayCount) {
    throw new AIServiceError(
      'invalid-output',
      `AI returned ${record.itinerary.length} day(s), expected ${dayCount}.`,
    )
  }

  const knownAttractions = new Set(data.attractions.map((attraction) => attraction.id))
  const knownRestaurants = new Set(data.restaurants.map((restaurant) => restaurant.id))
  const generatedNotes: string[] = []

  const itinerary = record.itinerary.map((item, index) =>
    normalizeItineraryDay(
      item,
      index + 1,
      knownAttractions,
      knownRestaurants,
      data.hotel,
      generatedNotes,
    ),
  )
  const itineraryRefersToAtLeastOneKnownAttraction =
    knownAttractions.size === 0 || itinerary.some((day) =>
      [day.morning, day.afternoon, day.evening].some((session) => session.attractionId !== undefined))
  if (!itineraryRefersToAtLeastOneKnownAttraction) {
    generatedNotes.unshift(
      'The AI did not reference any verified attraction; the itinerary may rely on generic activities.',
    )
  }

  const tips = sanitizeStringArray(record.tips)

  return {
    tripSummary: {
      destination: data.destination?.name ?? 'Unknown destination',
      travelers: data.trip.travelers,
      days: dayCount,
    },
    itinerary,
    tips,
    assumptions: [...data.assumptions, ...generatedNotes, ...sanitizeStringArray(record.assumptions)],
  }
}