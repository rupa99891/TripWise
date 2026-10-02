/** Destination categories accepted by the backend destination model. */
export const DESTINATION_CATEGORIES = [
  'Nature',
  'Beach',
  'Hill Station',
  'Heritage',
  'Adventure',
  'Spiritual',
  'City',
  'Wildlife',
] as const

export type DestinationCategory = (typeof DESTINATION_CATEGORIES)[number]

/** Shape of the backend GET /api/health response. */
export interface HealthResponse {
  status: 'ok' | 'degraded'
  message: string
  uptime: number
  timestamp: string
  database: 'connected' | 'disconnected'
}

/** Pagination metadata returned alongside every list response. */
export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Envelope for every paginated list response. */
export interface Paginated<T> {
  data: T[]
  pagination: PaginationMeta
}

/** Query options accepted by list endpoints. */
export interface PaginationParams {
  page?: number
  limit?: number
}

export interface Destination {
  _id: string
  name: string
  city: string
  country: string
  description: string
  category: DestinationCategory
  image: string
  latitude: number
  longitude: number
  createdAt: string
  updatedAt: string
}

/** Filters accepted by GET /api/destinations. */
export interface DestinationQuery extends PaginationParams {
  search?: string
  category?: string
  city?: string
  country?: string
}

export interface Hotel {
  _id: string
  name: string
  destination: string
  description: string
  pricePerNight: number
  rating: number
  roomsAvailable: number
  image: string
  amenities: string[]
  createdAt: string
  updatedAt: string
}

export interface Restaurant {
  _id: string
  name: string
  destination: string
  description: string
  cuisine: string[]
  averageCostPerPerson: number
  rating: number
  image: string
  famousFor: string[]
  createdAt: string
  updatedAt: string
}

export interface Attraction {
  _id: string
  name: string
  destination: string
  description: string
  category: string
  entryFee: number
  rating: number
  image: string
  openingTime: string
  closingTime: string
  createdAt: string
  updatedAt: string
}

/** Query options for related-data endpoints (hotels/restaurants/attractions). */
export interface RelatedQuery extends PaginationParams {
  destination: string
}

export interface ItineraryDay {
  day: number
  title: string
  activities: string[]
}

export interface Trip {
  _id: string
  startingLocation: string
  destination: string
  travelers: number
  budget: number
  days: number
  preferences: string[]
  foodPlan?: FoodPlanLevel
  numberOfRooms?: number
  numberOfNights?: number
  selectedHotel?: string
  selectedRestaurants: string[]
  selectedAttractions: string[]
  itinerary: ItineraryDay[]
  generatedItinerary?: GeneratedItinerary | null
  createdAt: string
  updatedAt: string
}

/** Payload accepted by POST /api/trips. */
export interface TripInput {
  startingLocation: string
  destination: string
  travelers: number
  budget: number
  days: number
  preferences?: string[]
  foodPlan?: FoodPlanLevel
  numberOfRooms?: number
  numberOfNights?: number
  selectedHotel?: string
  selectedRestaurants?: string[]
  selectedAttractions?: string[]
}

/** Food plan levels accepted by the budget calculator. */
export type FoodPlanLevel = 'budget' | 'standard' | 'premium'

/** A per-person-per-day food estimate, configured on the backend. */
export interface FoodPlan {
  id: FoodPlanLevel
  name: string
  perPersonPerDay: number
  /** Short explanation served with the plan (optional in older configs). */
  description?: string
}

/** Static planning knobs served by GET /api/budget/config. */
export interface BudgetConfig {
  foodPlans: FoodPlan[]
  defaultTransportBudget: number
  defaultMiscellaneousPercentage: number
}

/** Individual cost lines returned by the budget calculator. */
export interface BudgetBreakdown {
  accommodation: number
  food: number
  attractions: number
  transport: number
  miscellaneous: number
}

/** Payload sent to POST /api/budget/calculate. */
export interface BudgetCalculateInput {
  budget: number
  travelers: number
  days: number
  hotelId?: string | null
  foodPlan?: FoodPlanLevel
  miscellaneousPercentage?: number
  transportBudget?: number
  attractionIds?: string[]
}

/** Full result of POST /api/budget/calculate. */
export interface BudgetResult {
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

/** Whether a plan stays within or over the user's budget. */
export type OptimizerStatus = 'WITHIN_BUDGET' | 'OVER_BUDGET'

/** Lean hotel shape evaluated by the optimizer engine. */
export interface OptimizerHotelOption {
  _id: string
  name: string
  pricePerNight: number
  rating: number
  roomsAvailable: number
  amenities: string[]
}

/** Lean attraction shape evaluated by the optimizer engine. */
export interface OptimizerAttractionOption {
  _id: string
  name: string
  entryFee: number
  category: string
  rating: number
}

/** Itemized costs (Phase 3 rules) plus the plan total. */
export interface OptimizerBreakdown {
  accommodation: number
  food: number
  attractions: number
  transport: number
  miscellaneous: number
  total: number
}

/** One recommended hotel × food-plan × attractions combination. */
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

/** Outcome summary of an optimizer run. */
export interface OptimizerSummary {
  feasible: boolean
  candidatesEvaluated: number
  minTotalCost: number | null
  budgetShortfall: number | null
  message: string | null
}

/** Echo of the validated optimize request. */
export interface OptimizerInput {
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

/** Payload sent to POST /api/optimizer/optimize. */
export interface OptimizerRequest {
  destinationId: string
  startingLocation?: string
  travelers: number
  days: number
  totalBudget: number
  foodPlan?: FoodPlanLevel | null
  transportBudget?: number | null
  selectedHotelId?: string | null
  selectedAttractionIds?: string[]
  preferences?: string[]
}

/** Full response of POST /api/optimizer/optimize. */
export interface OptimizerResponse {
  input: OptimizerInput
  summary: OptimizerSummary
  recommendations: OptimizerPlan[]
}

// --- AI itinerary (Phase 6) ---------------------------------------------------

/** Pace preference used to shape the AI-planned itinerary. */
export type ItineraryPace = 'relaxed' | 'balanced' | 'active'

/** A single planned activity block within an itinerary day. */
export interface ItinerarySession {
  activity: string
  description: string
  /** Present only when the session references a verified attraction. */
  attractionId?: string
}

export interface ItineraryMeals {
  breakfast?: string
  lunch?: string
  dinner?: string
}

/** One day of the generated itinerary. */
export interface ItineraryGeneratedDay {
  day: number
  title: string
  morning: ItinerarySession
  afternoon: ItinerarySession
  evening: ItinerarySession
  meals: ItineraryMeals
  stay: { hotel?: string }
  notes: string[]
}

export interface ItineraryTripSummary {
  destination: string
  travelers: number
  days: number
}

/** Validated, persistable AI itinerary returned by the backend. */
export interface GeneratedItinerary {
  tripSummary: ItineraryTripSummary
  itinerary: ItineraryGeneratedDay[]
  tips: string[]
  assumptions: string[]
}

/** Payload sent to POST /api/itinerary/generate. */
export interface ItineraryGenerateRequest {
  tripId: string
  preferences?: {
    interests?: string[]
    pace?: ItineraryPace
    foodPreference?: string
    specialRequests?: string
  }
}

/** Response of POST /api/itinerary/generate. */
export interface ItineraryGenerateResponse extends GeneratedItinerary {
  tripId: string
}

// --- External travel APIs (Phase 7) -------------------------------------------

/** A resolved place with coordinates (geocoded or from the database). */
export interface GeoLocation {
  name: string
  country: string
  countryCode: string
  latitude: number
  longitude: number
  timezone: string | null
}

/** Response of GET /api/location/search. */
export interface LocationSearchResult {
  results: GeoLocation[]
  provider: string
  cached: boolean
}

export interface CurrentWeather {
  temperature: number
  precipitation: number | null
  weatherCode: number | null
  condition: string
  windSpeed: number | null
}

export interface WeatherDay {
  date: string
  weatherCode: number | null
  condition: string
  temperatureMax: number
  temperatureMin: number
  precipitationProbability: number | null
}

/** Response of GET /api/weather. */
export interface WeatherReport {
  location: GeoLocation
  current: CurrentWeather | null
  forecast: WeatherDay[]
  provider: string
  cached: boolean
  fetchedAt: string
}

/** Query accepted by GET /api/weather. */
export interface WeatherQuery {
  destination?: string
  name?: string
  latitude?: number
  longitude?: number
  days?: number
}

/** Routing modes accepted by GET /api/distance. */
export type TravelMode = 'driving' | 'walking' | 'cycling'

/** Response of GET /api/distance. */
export interface TravelDistance {
  origin: GeoLocation
  destination: GeoLocation
  distanceKm: number
  durationMinutes: number | null
  mode: string
  provider: string
  cached: boolean
}

/** Query accepted by GET /api/distance. */
export interface DistanceQuery {
  origin?: string
  destination?: string
  originLatitude?: number
  originLongitude?: number
  destinationLatitude?: number
  destinationLongitude?: number
  mode?: TravelMode
}