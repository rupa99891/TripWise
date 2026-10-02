/** Rooms a group of travelers needs (seats are shared two per room). */
export function requiredRooms(travelers: number): number {
  if (!Number.isFinite(travelers) || travelers < 1) return 0
  return Math.ceil(travelers / 2)
}

/** Nights on the ground: the arrival day is not billed as a night. */
export function tripNights(days: number): number {
  if (!Number.isFinite(days) || days < 1) return 0
  return Math.max(days - 1, 0)
}

/**
 * Frontend display estimate for a single hotel's stay cost. Uses the exact
 * Phase 3 rule (rooms x price x nights) for per-card/comparison display;
 * the authoritative total always comes from the budget calculation API.
 */
export function estimateHotelCost(pricePerNight: number, travelers: number, days: number): number {
  const rooms = requiredRooms(travelers)
  const nights = tripNights(days)
  return rooms * pricePerNight * nights
}

/** Sum of unique entry fees (duplicates count once). */
export function sumUniqueEntryFees(fees: number[]): number {
  return [...new Set(fees)].reduce((sum, fee) => sum + fee, 0)
}