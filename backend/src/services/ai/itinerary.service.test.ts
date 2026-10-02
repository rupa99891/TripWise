import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { HttpError } from '../../utils/http-error.js'
import {
  AIServiceError,
  type AICompleteParams,
  type AIService,
  type GeneratedItinerary,
  type ResolvedTripData,
} from './ai.types.js'
import { generateItinerary } from './itinerary.service.js'
import {
  buildItineraryContext,
  buildItineraryPrompt,
  parseAndValidateItinerary,
} from './itinerary.context.js'

// --- Fixtures ----------------------------------------------------------------

const TRIP_ID = '64b000000000000000000001'
const DEST_ID = 'd1'
const HOTEL_ID = 'h1'

const DUMMY_DATA: ResolvedTripData = {
  trip: {
    id: TRIP_ID,
    startingLocation: 'Delhi',
    travelers: 2,
    days: 3,
    totalBudget: 20000,
    preferences: [],
  },
  destination: {
    id: DEST_ID,
    name: 'Manali',
    city: 'Manali',
    country: 'India',
    category: 'Hill Station',
    description: 'Snow-capped peaks and pine forests.',
  },
  hotel: {
    id: HOTEL_ID,
    name: 'Mountain Stay',
    pricePerNight: 2000,
    rating: 4.5,
    rooms: 1,
    nights: 2,
  },
  foodPlan: { name: 'Standard', perPersonPerDay: 800 },
  attractions: [
    { id: 'a1', name: 'Hadimba Temple', description: 'Wooden temple in the woods.', entryFee: 100 },
    { id: 'a2', name: 'Solang Valley', description: 'Meadows and adventure sports.', entryFee: 200 },
    { id: 'a3', name: 'Old Manali', description: 'Cafés and narrow lanes.', entryFee: 150 },
  ],
  restaurants: [
    { id: 'r1', name: 'The Bistro', description: 'Cozy café serving local thalis.' },
    { id: 'r2', name: 'Café Himalaya', description: 'Wood-fired pizzas and shakes.' },
  ],
  assumptions: ['Standard food plan assumed for budgeting.'],
}

function session(activity: string, attractionId?: string | null): string {
  const body = `"activity":"${activity}","description":"${activity} details."`
  return `{${body}${attractionId ? `,"attractionId":"${attractionId}"` : ''}}`
}

function dayJSON(
  num: number,
  options: { attractionId?: string | null; meals?: string } = {},
): string {
  const meals = options.meals ?? `"lunch":"The Bistro"`
  return [
    `{"day":${num}`,
    `"title":"Day ${num}"`,
    `"morning":${session('Morning walk', options.attractionId)}`,
    `"afternoon":${session('Temple visit', options.attractionId)}`,
    `"evening":${session('Evening stroll')}`,
    `"meals":{${meals}}`,
    `"stay":{"hotel":"Wrong Hotel"}`,
    `"notes":["Note ${num}"]}`,
  ].join(',')
}

function validItineraryJSON(days = 3, attractionId: string | null = 'a1'): string {
  const daysList = Array.from({ length: days }, (_, i) => dayJSON(i + 1, { attractionId })).join(',')
  return `{"tripSummary":{"destination":"Manali","travelers":2,"days":${days}},"itinerary":[${daysList}],"tips":["Book ahead"],"assumptions":["AI note"]}`
}

// --- Mocks -------------------------------------------------------------------

function aiReturning(
  text: string | (() => Promise<string>),
  configured = true,
): { service: AIService; calls: AICompleteParams[] } {
  const calls: AICompleteParams[] = []
  const service: AIService = {
    isConfigured: () => configured,
    async complete(params: AICompleteParams): Promise<string> {
      calls.push(params)
      if (!configured) {
        throw new AIServiceError('not-configured', 'AI itinerary generation is not configured.')
      }
      return typeof text === 'function' ? text() : text
    },
  }
  return { service, calls }
}

function isHttpError(error: unknown, status: number): error is HttpError {
  return error instanceof HttpError && error.status === status
}

async function run(
  body: Record<string, unknown>,
  overrides: {
    data?: ResolvedTripData
    aiService?: AIService
    persist?: (id: string, output: GeneratedItinerary) => Promise<void>
  } = {},
): Promise<{ result: GeneratedItinerary & { tripId: string }; persistCalls: Array<{ id: string; output: GeneratedItinerary }> }> {
  const data = overrides.data ?? DUMMY_DATA
  const persistCalls: Array<{ id: string; output: GeneratedItinerary }> = []
  const aiService = overrides.aiService ?? aiReturning(validItineraryJSON()).service
  const result = await generateItinerary(body, {
    aiService,
    loadVerifiedTripData: async (tripId) => {
      if (tripId !== data.trip.id) {
        throw new HttpError(404, 'Trip not found.')
      }
      return data
    },
    persistItinerary: async (id, output) => {
      persistCalls.push({ id, output })
      if (overrides.persist) {
        await overrides.persist(id, output)
      }
    },
  })
  return { result, persistCalls }
}

// --- Tests -------------------------------------------------------------------

describe('generateItinerary — happy paths', () => {
  it('TEST 1: valid 3-day request generates, validates and persists exactly 3 days', async () => {
    const { result, persistCalls } = await run({ tripId: TRIP_ID })
    assert.equal(result.tripId, TRIP_ID)
    assert.deepEqual(result.tripSummary, { destination: 'Manali', travelers: 2, days: 3 })
    assert.equal(result.itinerary.length, 3)
    assert.deepEqual(result.itinerary.map((d) => d.day), [1, 2, 3])
    assert.deepEqual(result.tips, ['Book ahead'])
    assert.equal(persistCalls.length, 1)
    assert.equal(persistCalls[0].id, TRIP_ID)
    assert.ok(result.assumptions.includes('AI note'))
    assert.ok(result.assumptions.includes('Standard food plan assumed for budgeting.'))
  })

  it('TEST 2: a 1-day trip produces exactly 1 day', async () => {
    const data: ResolvedTripData = { ...DUMMY_DATA, trip: { ...DUMMY_DATA.trip, days: 1 } }
    const { result } = await run(
      { tripId: TRIP_ID },
      { data, aiService: aiReturning(validItineraryJSON(1)).service },
    )
    assert.equal(result.itinerary.length, 1)
    assert.equal(result.tripSummary.days, 1)
  })

  it('TEST 3: an invalid tripId format is rejected with 400 by the real loader', async () => {
    const { service } = aiReturning(validItineraryJSON())
    await assert.rejects(
      generateItinerary({ tripId: 'not-a-valid-object-id-1' }, { aiService: service }),
      (error: unknown) => isHttpError(error, 400),
    )
  })

  it('TEST 4: trip that does not exist surfaces a 404', async () => {
    await assert.rejects(
      run({ tripId: '64b000000000000000000999' }),
      (error: unknown) => isHttpError(error, 404),
    )
  })

  it('TEST 5: missing tripId is rejected with 400', async () => {
    await assert.rejects(
      run({}),
      (error: unknown) => isHttpError(error, 400),
    )
  })

  it('TEST 6: regeneration is allowed and persists again (last write wins)', async () => {
    const { persistCalls } = await run({ tripId: TRIP_ID })
    assert.equal(persistCalls.length, 1)
    const { persistCalls: second } = await run({ tripId: TRIP_ID })
    assert.equal(second.length, 1)
    assert.deepEqual(second[0].output.itinerary[0], persistCalls[0].output.itinerary[0])
  })
})

describe('generateItinerary — provider errors', () => {
  it('TEST 7: AI not configured returns 503 with a friendly message', async () => {
    const { service } = aiReturning('', false)
    await assert.rejects(
      generateItinerary({ tripId: TRIP_ID }, { aiService: service }),
      (error: unknown) =>
        isHttpError(error, 503) && error.message === 'AI itinerary generation is not configured.',
    )
  })

  it('TEST 8: provider HTTP failure maps to a friendly 502', async () => {
    const failing: AIService = {
      isConfigured: () => true,
      async complete() {
        throw new AIServiceError('provider', 'AI provider returned HTTP 429.')
      },
    }
    await assert.rejects(
      generateItinerary({ tripId: TRIP_ID }, { aiService: failing, loadVerifiedTripData: async () => DUMMY_DATA }),
      (error: unknown) =>
        isHttpError(error, 502) &&
        error.message === 'The AI provider could not generate an itinerary. Please try again.',
    )
  })

  it('TEST 9: timeout maps to a friendly 502', async () => {
    const service: AIService = {
      isConfigured: () => true,
      async complete() {
        throw new AIServiceError('timeout', 'AI provider request timed out after 40000ms.')
      },
    }
    await assert.rejects(
      generateItinerary({ tripId: TRIP_ID }, { aiService: service, loadVerifiedTripData: async () => DUMMY_DATA }),
      (error: unknown) => isHttpError(error, 502),
    )
  })

  it('TEST 10: network failure maps to a friendly 502', async () => {
    const service: AIService = {
      isConfigured: () => true,
      async complete() {
        throw new AIServiceError('network', 'Unable to reach the AI provider.')
      },
    }
    await assert.rejects(
      generateItinerary({ tripId: TRIP_ID }, { aiService: service, loadVerifiedTripData: async () => DUMMY_DATA }),
      (error: unknown) => isHttpError(error, 502),
    )
  })

  it('TEST 11: unparseable AI output maps to a friendly 502', async () => {
    const { service } = aiReturning('this is definitely not json')
    await assert.rejects(
      generateItinerary({ tripId: TRIP_ID }, { aiService: service, loadVerifiedTripData: async () => DUMMY_DATA }),
      (error: unknown) => isHttpError(error, 502),
    )
  })
})

describe('parseAndValidateItinerary — safety of the AI output', () => {
  it('TEST 12: markdown-fenced JSON is accepted', () => {
    const output = parseAndValidateItinerary(`\`\`\`json\n${validItineraryJSON()}\n\`\`\``, DUMMY_DATA)
    assert.equal(output.itinerary.length, 3)
  })

  it('TEST 13: a mismatched day count is rejected entirely', () => {
    assert.throws(
      () => parseAndValidateItinerary(validItineraryJSON(2), DUMMY_DATA),
      (error: unknown) => error instanceof AIServiceError && error.code === 'invalid-output',
    )
  })

  it('TEST 14: unknown attraction ids are removed and noted in assumptions', () => {
    const output = parseAndValidateItinerary(
      validItineraryJSON(3, 'attraction-that-does-not-exist'),
      DUMMY_DATA,
    )
    for (const day of output.itinerary) {
      assert.equal(day.morning.attractionId, undefined)
      assert.equal(day.afternoon.attractionId, undefined)
    }
    assert.ok(output.assumptions.some((note) => note.includes('referenced attraction')))
  })

  it('TEST 15: with no verified references at all a planning note is added', () => {
    const output = parseAndValidateItinerary(validItineraryJSON(3, null), DUMMY_DATA)
    assert.ok(output.assumptions.some((note) => note.includes('did not reference any verified attraction')))
  })

  it('TEST 16: the hotel is always normalized back to the verified hotel', () => {
    const output = parseAndValidateItinerary(validItineraryJSON(), DUMMY_DATA)
    for (const day of output.itinerary) {
      assert.deepEqual(day.stay, { hotel: 'Mountain Stay' })
    }
  })

  it('TEST 17: unknown restaurant ids inside meals are stripped with a note', () => {
    const meals = `"lunch":{"text":"Coffee","restaurantId":"restaurant-that-does-not-exist"}`
    const days = `${dayJSON(1, { attractionId: 'a1', meals })},${dayJSON(2, { attractionId: 'a1' })},${dayJSON(3, { attractionId: 'a1' })}`
    const raw = `{"tripSummary":{"destination":"Manali","travelers":2,"days":3},"itinerary":[${days}],"tips":[],"assumptions":[]}`
    const output = parseAndValidateItinerary(raw, DUMMY_DATA)
    assert.equal(output.itinerary[0].meals.lunch, 'Coffee')
    assert.ok(output.assumptions.some((note) => note.includes('referenced restaurant')))
  })

  it('TEST 18: verified restaurant names mentioned as plain text are kept', () => {
    const output = parseAndValidateItinerary(validItineraryJSON(), DUMMY_DATA)
    assert.equal(output.itinerary[0].meals.lunch, 'The Bistro')
  })
})

describe('request preferences', () => {
  it('TEST 19: an invalid pace value is rejected with 400', async () => {
    await assert.rejects(
      run({ tripId: TRIP_ID, preferences: { pace: 'sprint' } }),
      (error: unknown) => isHttpError(error, 400),
    )
  })

  it('TEST 20: pace, interests and special requests reach the AI user prompt', async () => {
    const { service, calls } = aiReturning(validItineraryJSON())
    await generateItinerary(
      {
        tripId: TRIP_ID,
        preferences: { pace: 'relaxed', interests: ['Temples'], specialRequests: 'Avoid early mornings.' },
      },
      { aiService: service, loadVerifiedTripData: async () => DUMMY_DATA, persistItinerary: async () => {} },
    )
    assert.equal(calls.length, 1)
    assert.equal(calls[0].jsonMode, true)
    const userContent = calls[0].messages[1].content
    assert.ok(userContent.includes('"pace": "relaxed"'))
    assert.ok(userContent.includes('Temples'))
    assert.ok(userContent.includes('Avoid early mornings.'))
    const systemContent = calls[0].messages[0].content
    assert.ok(systemContent.includes('Never invent'))
  })

  it('TEST 21: every preference defaults gracefully when omitted', async () => {
    const { result } = await run({ tripId: TRIP_ID })
    assert.equal(result.itinerary.length, 3)
  })
})

describe('verified budget context', () => {
  it('TEST 22: the budget passed to the AI is recomputed only from DB values', () => {
    const context = buildItineraryContext(DUMMY_DATA, { interests: [], pace: null, foodPreference: null, specialRequests: null })
    assert.equal(context.budget.accommodation, 4000)
    assert.equal(context.budget.food, 4800)
    assert.equal(context.budget.attractions, 900)
    assert.equal(context.budget.transport, 3000)
    assert.equal(context.budget.total, 13970)
    assert.equal(context.budget.remaining, 6030)
  })

  it('TEST 23: the prompt is built with correct message roles', () => {
    const context = buildItineraryContext(DUMMY_DATA, { interests: [], pace: 'balanced', foodPreference: null, specialRequests: null })
    const { system, user } = buildItineraryPrompt(context)
    assert.ok(system.includes('VERIFIED FACTS'))
    assert.ok(user.includes('Produce EXACTLY 3 day object(s) in "itinerary"'))
    assert.ok(user.includes('"a1"'))
  })
})