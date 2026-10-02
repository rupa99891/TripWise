import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { HttpError } from '../utils/http-error.js'
import {
  assignRooms,
  calculateBudget,
  calculateNights,
  deduplicateIds,
  normalizeBudgetRequest,
  type BudgetCalculation,
} from './budget-calculator.js'

interface CalcOptions {
  travelers?: number
  days?: number
  budget?: number
  hotelPricePerNight?: number | null
  foodPerPersonPerDay?: number
  attractionEntryFees?: number[]
  transportBudget?: number
  miscellaneousPercentage?: number
}

/** Runs the pure calculator with test-friendly defaults. */
function calc(options: CalcOptions = {}): BudgetCalculation {
  return calculateBudget({
    travelers: options.travelers ?? 4,
    days: options.days ?? 3,
    budget: options.budget ?? 30000,
    hotelPricePerNight: options.hotelPricePerNight ?? null,
    foodPlan: { perPersonPerDay: options.foodPerPersonPerDay ?? 800 },
    attractionEntryFees: options.attractionEntryFees ?? [],
    transportBudget: options.transportBudget ?? 5000,
    miscellaneousPercentage: options.miscellaneousPercentage ?? 10,
  })
}

describe('rooms and nights', () => {
  it('assigns ceil(travelers / 2) rooms', () => {
    assert.equal(assignRooms(1), 1)
    assert.equal(assignRooms(2), 1)
    assert.equal(assignRooms(3), 2)
    assert.equal(assignRooms(4), 2)
    assert.equal(assignRooms(5), 3)
    assert.equal(assignRooms(6), 3)
  })

  it('nights are max(days - 1, 0)', () => {
    assert.equal(calculateNights(1), 0)
    assert.equal(calculateNights(2), 1)
    assert.equal(calculateNights(3), 2)
    assert.equal(calculateNights(5), 4)
  })
})

describe('accommodation uses rooms x price x nights', () => {
  it('TEST 1: 4 travelers, 3 days, Rs2000/night -> Rs8000', () => {
    const result = calc({ travelers: 4, days: 3, hotelPricePerNight: 2000 })
    assert.equal(result.rooms, 2)
    assert.equal(result.nights, 2)
    assert.equal(result.breakdown.accommodation, 2 * 2000 * 2)
  })

  it('TEST 2: 1 traveler, 1 day -> 1 room, 0 nights, Rs0', () => {
    const result = calc({ travelers: 1, days: 1, hotelPricePerNight: 2000 })
    assert.equal(result.rooms, 1)
    assert.equal(result.nights, 0)
    assert.equal(result.breakdown.accommodation, 0)
  })

  it('TEST 3: 5 travelers, 4 days, Rs1500/night -> Rs13500', () => {
    const result = calc({ travelers: 5, days: 4, hotelPricePerNight: 1500 })
    assert.equal(result.rooms, 3)
    assert.equal(result.nights, 3)
    assert.equal(result.breakdown.accommodation, 3 * 1500 * 3)
  })

  it('never multiplies the hotel price by travelers', () => {
    const result = calc({ travelers: 6, days: 3, hotelPricePerNight: 2000 })
    assert.equal(result.breakdown.accommodation, 3 * 2000 * 2)
    assert.notEqual(result.breakdown.accommodation, 6 * 2000 * 2)
  })
})

describe('attractions', () => {
  it('TEST 4: duplicate ids are counted once', () => {
    assert.deepEqual(deduplicateIds(['a', 'a', 'b']), ['a', 'b'])
    assert.deepEqual(deduplicateIds(['x', 'x', 'x']), ['x'])
    assert.deepEqual(deduplicateIds([]), [])
  })

  it('TEST 8: no attractions -> Rs0 cost', () => {
    const result = calc()
    assert.equal(result.breakdown.attractions, 0)
  })

  it('sums entry fees once, multiplied by travelers', () => {
    const result = calc({ travelers: 3, attractionEntryFees: [100, 200, 100] })
    assert.equal(result.breakdown.attractions, (100 + 200 + 100) * 3)
  })
})

describe('food', () => {
  it('food = travelers x days x per-person-per-day', () => {
    const result = calc({ travelers: 4, days: 3, foodPerPersonPerDay: 800 })
    assert.equal(result.breakdown.food, 4 * 3 * 800)
  })
})

describe('miscellaneous and totals', () => {
  it('miscellaneous is a percentage of the subtotal', () => {
    const result = calc({ transportBudget: 5000, miscellaneousPercentage: 10 })
    const subtotal =
      result.breakdown.accommodation +
      result.breakdown.food +
      result.breakdown.attractions +
      result.breakdown.transport
    assert.equal(result.subtotal, subtotal)
    assert.equal(result.breakdown.miscellaneous, Math.round((subtotal * 10) / 100))
    assert.equal(result.total, subtotal + result.breakdown.miscellaneous)
  })

  it('TEST 9: remaining = budget - total', () => {
    const budget = 30000
    const result = calc({ budget })
    assert.equal(result.remaining, budget - result.total)
  })

  it('TEST 10: per-person = total / travelers', () => {
    const result = calc({ travelers: 4 })
    assert.equal(result.perPerson, result.total / 4)
  })
})

describe('no hotel and finiteness', () => {
  it('TEST 7: no hotel -> accommodation Rs0 and all figures finite', () => {
    const result = calc({ hotelPricePerNight: null, travelers: 2, days: 2 })
    assert.equal(result.breakdown.accommodation, 0)
    const values = [
      result.subtotal,
      result.total,
      result.remaining,
      result.perPerson,
      ...Object.values(result.breakdown),
    ]
    for (const value of values) {
      assert.ok(Number.isFinite(value), `expected a finite number but got ${value}`)
      assert.ok(!Number.isNaN(value), 'NaN was produced')
    }
  })
})

describe('input validation', () => {
  it('TEST 5: zero or invalid travelers are rejected', () => {
    assert.throws(
      () => normalizeBudgetRequest({ travelers: 0, days: 2, budget: 1000 }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
    assert.throws(
      () => normalizeBudgetRequest({ travelers: 2.5, days: 2, budget: 1000 }),
      HttpError,
    )
    assert.throws(
      () => normalizeBudgetRequest({ travelers: '2', days: 2, budget: 1000 }),
      HttpError,
    )
  })

  it('rejects zero days', () => {
    assert.throws(
      () => normalizeBudgetRequest({ travelers: 2, days: 0, budget: 1000 }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
  })

  it('TEST 6: negative budget is rejected', () => {
    assert.throws(
      () => normalizeBudgetRequest({ travelers: 2, days: 2, budget: -1 }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
  })

  it('rejects invalid food plans and miscellaneous percentages', () => {
    assert.throws(
      () => normalizeBudgetRequest({ travelers: 2, days: 2, budget: 1000, foodPlan: 'luxury' }),
      HttpError,
    )
    assert.throws(
      () =>
        normalizeBudgetRequest({
          travelers: 2,
          days: 2,
          budget: 1000,
          miscellaneousPercentage: 120,
        }),
      HttpError,
    )
    assert.throws(
      () =>
        normalizeBudgetRequest({
          travelers: 2,
          days: 2,
          budget: 1000,
          miscellaneousPercentage: '10',
        }),
      HttpError,
    )
  })

  it('applies sensible defaults for omitted values', () => {
    const input = normalizeBudgetRequest({ travelers: 2, days: 2, budget: 1000 })
    assert.equal(input.foodPlan, 'standard')
    assert.equal(input.miscellaneousPercentage, 10)
    assert.equal(input.transportBudget, 3000)
    assert.equal(input.hotelId, null)
    assert.deepEqual(input.attractionIds, [])
  })
})