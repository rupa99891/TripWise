import type { ItineraryGenerateRequest, ItineraryGenerateResponse } from '../../types/api'
import { apiFetch } from './client'

/**
 * Asks the backend to generate a personalized AI itinerary for an existing
 * trip. All facts (prices, attractions, hotel, days) come from the trip's
 * verified data; the AI only arranges them.
 */
export function generateItinerary(
  input: ItineraryGenerateRequest,
): Promise<ItineraryGenerateResponse> {
  return apiFetch<ItineraryGenerateResponse>('/api/itinerary/generate', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}