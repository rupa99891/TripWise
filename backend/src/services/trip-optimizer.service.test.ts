import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_TRANSPORT_BUDGET, FOOD_PLANS } from '../config/budget.js'
import { HttpError } from '../utils/http-error.js'
import { calculateBudget, deduplicateIds } from './budget-calculator.js'
import {
  generateOptimizerRecommendations,
  normalizeOptimizerRequest,
  type OptimizerEngineInput,
} from './trip-optimizer.calculator.js'

const HOTELS = [
  { _id: 'h1', name: 'Aurora Hotel', pricePerNight: 2000, rating: 4.5, roomsAvailable: 20, amenities: ['Wi-Fi', 'Pool'] },
  { _id: 'h2', name: 'Blue Peaks Resort', pricePerNight: 1500, rating: 3.8, roomsAvailable: 10, amenities: ['Wi-Fi', 'Spa'] },
  { _id: 'h3', name: 'City Suites', pricePerNight: 1800, rating: 4.1, roomsAvailable: 5, amenities: ['Wi-Fi'] },
  { _id: 'h4', name: 'Dawn Palace', pricePerNight: 3000, rating: 4.8, roomsAvailable: 12, amenities: ['Pool'] },
  { _id: 'h5', name: 'Eagle Lodge', pricePerNight: 900, rating: 3.2, roomsAvailable: 4, amenities: ['Wi-Fi'] },
]

const ATTRACTIONS = [
  { _id: 'a1', name: 'Sunrise Point', entryFee: 100, category: 'Nature', rating: 4.7 },
  { _id: 'a2', name: 'City Museum', entryFee: 200, category: 'Museum', rating: 4.5 },
  { _id: 'a3', name: 'Beach Walk', entryFee: 50, category: 'Nature', rating: 4.2 },
  { _id: 'a4', name: 'Grand Temple', entryFee: 150, category: 'Heritage', rating: 4.6 },
  { _id: 'a5', name: 'Stadium Tour', entryFee: 350, category: 'Sports', rating: 4.0 },
]

/** Runs the engine with test-friendly defaults (rooms = 2 for 4 travelers). */
function run(overrides: Partial<OptimizerEngineInput> = {}) {
  const input: OptimizerEngineInput = {
    destinationId: 'dest-1',
    startingLocation: null,
    travelers: 4,
    days: 3,
    totalBudget: 30000,
    foodPlan: null,
    transportBudget: null,
    selectedHotelId: null,
    selectedAttractionIds: [],
    preferences: [],
    hotels: HOTELS,
    attractions: ATTRACTIONS,
    foodPlans: FOOD_PLANS,
    ...overrides,
  }
  return generateOptimizerRecommendations(input)
}

describe('rooms and nights derived from travelers/days', () => {
  it('TEST 1: 4 travelers, 3 days -> 2 rooms, 2 nights on every plan', () => {
    const result = run()
    assert.equal(result.feasible, true)
    assert.equal(result.recommendations.length, 3)
    for (const plan of result.recommendations) {
      assert.equal(plan.rooms, 2)
      assert.equal(plan.nights, 2)
      assert.equal(plan.status, 'WITHIN_BUDGET')
      assert.ok(plan.breakdown.total <= 30000)
      assert.ok(plan.remainingBudget >= 0)
    }
  })

  it('TEST 2: 1 traveler, 3 days -> 1 room and every plan stays small', () => {
    const result = run({ travelers: 1 })
    assert.equal(result.candidatesEvaluated, 60)
    assert.equal(result.feasible, true)
    for (const plan of result.recommendations) {
      assert.equal(plan.rooms, 1)
      assert.equal(plan.nights, 2)
    }
  })

  it('TEST 3: 5 travelers, 4 days -> 3 rooms, 3 nights, feasible at 40000', () => {
    const result = run({ travelers: 5, days: 4, totalBudget: 40000 })
    assert.equal(result.feasible, true)
    assert.equal(result.minTotalCost, 23210)
    for (const plan of result.recommendations) {
      assert.equal(plan.rooms, 3)
      assert.equal(plan.nights, 3)
    }
  })

  it('TEST 4: one-day trip -> zero nights, zero accommodation, min cost 3850', () => {
    const result = run({ travelers: 1, days: 1 })
    assert.equal(result.candidatesEvaluated, 60)
    assert.equal(result.feasible, true)
    assert.equal(result.minTotalCost, 3850)
    for (const plan of result.recommendations) {
      assert.equal(plan.nights, 0)
      assert.equal(plan.breakdown.accommodation, 0)
    }
  })

  it('TEST 5: 9 travelers need 5 rooms and remain feasible', () => {
    const result = run({ travelers: 9, totalBudget: 50000 })
    assert.equal(result.feasible, true)
    assert.equal(result.minTotalCost, 34650)
    assert.equal(result.recommendations[0].rooms, 5)
  })
})

describe('availability filtering', () => {
  it('TEST 6: no hotel can accommodate a 41-person group', () => {
    const result = run({ travelers: 41, totalBudget: 1000000 })
    assert.equal(result.feasible, false)
    assert.equal(result.candidatesEvaluated, 0)
    assert.equal(result.minTotalCost, null)
    assert.match(result.message ?? '', /No hotel can accommodate 41 traveler\(s\)/)
  })

  it('TEST 18: destination with no hotels reports no availability', () => {
    const result = run({ hotels: [], totalBudget: 50000 })
    assert.equal(result.feasible, false)
    assert.equal(result.candidatesEvaluated, 0)
    assert.equal(result.message, 'No hotels available for this destination.')
    assert.deepEqual(result.recommendations, [])
  })
})

describe('candidate narrowing', () => {
  it('TEST 7: selected hotel narrows candidates to that hotel only', () => {
    const result = run({ selectedHotelId: 'h3' })
    assert.equal(result.candidatesEvaluated, 12)
    assert.equal(result.feasible, true)
    for (const plan of result.recommendations) {
      assert.equal(plan.hotel._id, 'h3')
    }
  })

  it('TEST 8: selected hotel outside the destination yields no feasible plan', () => {
    const result = run({ selectedHotelId: 'missing-hotel' })
    assert.equal(result.feasible, false)
    assert.equal(result.minTotalCost, null)
    assert.notEqual(result.message, null)
  })

  it('TEST 9: a selected food plan is the only one evaluated', () => {
    const result = run({ foodPlan: 'premium' })
    assert.equal(result.candidatesEvaluated, 20)
    assert.equal(result.feasible, true)
    for (const plan of result.recommendations) {
      assert.equal(plan.foodPlan.id, 'premium')
      assert.equal(plan.breakdown.food, 4 * 3 * 1200)
    }
  })

  it('TEST 10: without a food plan every plan is evaluated', () => {
    assert.equal(run().candidatesEvaluated, 60)
  })
})

describe('attraction handling', () => {
  it('TEST 11: pinned attractions are used exactly', () => {
    const result = run({ selectedAttractionIds: ['a1', 'a3'] })
    assert.equal(result.candidatesEvaluated, 15)
    assert.equal(result.feasible, true)
    for (const plan of result.recommendations) {
      assert.deepEqual(
        plan.attractions.map((attraction) => attraction._id).sort(),
        ['a1', 'a3'],
      )
      assert.equal(plan.breakdown.attractions, (100 + 50) * 4)
    }
  })

  it('TEST 12: duplicate pin ids are deduplicated before evaluation', () => {
    const pins = deduplicateIds(['a1', 'a1', 'a3'])
    assert.deepEqual(pins, ['a1', 'a3'])
    const result = run({ selectedAttractionIds: pins })
    assert.equal(result.recommendations[0].breakdown.attractions, (100 + 50) * 4)
  })

  it('TEST 13: no attractions -> only the none-bundle is cheapest-safe', () => {
    const result = run({ attractions: [] })
    assert.equal(result.candidatesEvaluated, 15)
    for (const plan of result.recommendations) {
      assert.deepEqual(plan.attractions, [])
      assert.equal(plan.breakdown.attractions, 0)
    }
  })

  it('TEST 19: preferences reorder bundles deterministically', () => {
    const result = run({ preferences: ['Sports'] })
    assert.equal(result.feasible, true)
    const rankedTop = result.recommendations[0]
    assert.ok(rankedTop.attractions.length <= 3)
    const withSports = run({ preferences: ['Sports'], selectedAttractionIds: ['a5'] })
    assert.equal(withSports.recommendations[0].breakdown.attractions, 350 * 4)
  })
})

describe('budget feasibility', () => {
  it('TEST 14: comfortable budget leaves a cushion on every plan', () => {
    const result = run({ totalBudget: 50000 })
    assert.equal(result.feasible, true)
    for (const plan of result.recommendations) {
      assert.ok(plan.remainingBudget > 0)
    }
  })

  it('TEST 15: an exact-fill budget returns exactly one feasible plan', () => {
    const result = run({ selectedHotelId: 'h3', foodPlan: 'standard', totalBudget: 21780 })
    assert.equal(result.feasible, true)
    assert.equal(result.candidatesEvaluated, 4)
    assert.equal(result.minTotalCost, 21780)
    assert.equal(result.recommendations.length, 1)
    assert.equal(result.recommendations[0].remainingBudget, 0)
    assert.equal(result.recommendations[0].status, 'WITHIN_BUDGET')
  })

  it('TEST 16: one rupee short reports the shortfall', () => {
    const result = run({ selectedHotelId: 'h3', foodPlan: 'standard', totalBudget: 21779 })
    assert.equal(result.feasible, false)
    assert.equal(result.candidatesEvaluated, 4)
    assert.equal(result.minTotalCost, 21780)
    assert.equal(result.budgetShortfall, 1)
    assert.match(result.message ?? '', /cheapest option costs ₹21,780, ₹1 over your budget\.$/)
    assert.deepEqual(result.recommendations, [])
  })

  it('TEST 17: a low budget yields no recommendations and a clear message', () => {
    const result = run({ totalBudget: 5000 })
    assert.equal(result.feasible, false)
    assert.equal(result.candidatesEvaluated, 60)
    assert.equal(result.minTotalCost, 13860)
    assert.equal(result.budgetShortfall, 8860)
    assert.deepEqual(result.recommendations, [])
    assert.match(result.message ?? '', /cheapest option costs ₹13,860/)
  })
})

describe('numerical integrity', () => {
  it('TEST 21: engine totals match the Phase 3 calculator exactly', () => {
    const result = run()
    for (const plan of result.recommendations) {
      const expected = calculateBudget({
        travelers: 4,
        days: 3,
        budget: 30000,
        hotelPricePerNight: plan.hotel.pricePerNight,
        foodPlan: { perPersonPerDay: plan.foodPlan.perPersonPerDay },
        attractionEntryFees: plan.attractions.map((attraction) => attraction.entryFee),
        transportBudget: DEFAULT_TRANSPORT_BUDGET,
        miscellaneousPercentage: 10,
      })
      assert.equal(plan.breakdown.total, expected.total)
      assert.equal(plan.breakdown.accommodation, expected.breakdown.accommodation)
      assert.equal(plan.breakdown.food, expected.breakdown.food)
      assert.equal(plan.breakdown.attractions, expected.breakdown.attractions)
      assert.equal(plan.breakdown.transport, expected.breakdown.transport)
      assert.equal(plan.breakdown.miscellaneous, expected.breakdown.miscellaneous)
      assert.equal(plan.remainingBudget, expected.remaining)
      assert.equal(plan.perPerson, expected.perPerson)
    }
  })

  it('TEST 22: no NaN or Infinity at any budget level', () => {
    for (const totalBudget of [0, 3000, 13860, 30000, 1000000]) {
      const result = run({ totalBudget })
      const values: number[] = [result.candidatesEvaluated]
      if (result.minTotalCost != null) values.push(result.minTotalCost)
      if (result.budgetShortfall != null) values.push(result.budgetShortfall)
      for (const plan of result.recommendations) {
        values.push(plan.score, plan.remainingBudget, plan.perPerson)
        values.push(...Object.values(plan.breakdown))
      }
      for (const value of values) {
        assert.ok(Number.isFinite(value), `non-finite value ${value} at budget ${totalBudget}`)
        assert.ok(!Number.isNaN(value), `NaN at budget ${totalBudget}`)
      }
    }
  })
})

describe('determinism', () => {
  it('TEST 20: identical input produces byte-identical output', () => {
    const first = run()
    const second = run()
    assert.deepEqual(second, first)
  })
})

describe('request normalization', () => {
  it('TEST 23: invalid travelers, days and budgets are rejected', () => {
    for (const invalid of [
      { destinationId: 'd', travelers: 0, days: 2, totalBudget: 1000 },
      { destinationId: 'd', travelers: 2.5, days: 2, totalBudget: 1000 },
      { destinationId: 'd', travelers: '2', days: 2, totalBudget: 1000 },
      { destinationId: 'd', travelers: 2, days: 0, totalBudget: 1000 },
      { destinationId: 'd', travelers: 2, days: 2, totalBudget: -1 },
      { destinationId: 'd', travelers: 2, days: 2, totalBudget: '1000' },
    ]) {
      assert.throws(
        () => normalizeOptimizerRequest(invalid),
        (error: unknown) => error instanceof HttpError && error.status === 400,
      )
    }
  })

  it('TEST 24: invalid food plans and negative transport are rejected', () => {
    assert.throws(
      () =>
        normalizeOptimizerRequest({
          destinationId: 'd',
          travelers: 2,
          days: 2,
          totalBudget: 1000,
          foodPlan: 'luxury',
        }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
    assert.throws(
      () =>
        normalizeOptimizerRequest({
          destinationId: 'd',
          travelers: 2,
          days: 2,
          totalBudget: 1000,
          transportBudget: -5,
        }),
      HttpError,
    )
  })

  it('TEST 25: a destination id is required and defaults are applied', () => {
    assert.throws(
      () => normalizeOptimizerRequest({ travelers: 2, days: 2, totalBudget: 1000 }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
    assert.throws(
      () => normalizeOptimizerRequest({ destinationId: '  ', travelers: 2, days: 2, totalBudget: 1000 }),
      HttpError,
    )

    const input = normalizeOptimizerRequest({
      destinationId: ' d1 ',
      travelers: 2,
      days: 2,
      totalBudget: 1000,
      selectedAttractionIds: ['a1', '', 7, 'a2'],
      preferences: ['Nature'],
    })
    assert.equal(input.destinationId, 'd1')
    assert.equal(input.foodPlan, null)
    assert.equal(input.transportBudget, null)
    assert.equal(input.selectedHotelId, null)
    assert.deepEqual(input.selectedAttractionIds, ['a1', 'a2'])
    assert.deepEqual(input.preferences, ['Nature'])
    assert.equal(input.startingLocation, null)
  })
})