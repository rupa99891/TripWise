import { useCallback, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { AttractionSelector } from '../components/budget/AttractionSelector'
import { FoodPlanSelector } from '../components/budget/FoodPlanSelector'
import { HotelComparison } from '../components/budget/HotelComparison'
import { HotelSelector } from '../components/budget/HotelSelector'
import { NumberField } from '../components/budget/NumberField'
import { StepNav } from '../components/budget/StepNav'
import { TripSelectionSummary } from '../components/budget/TripSelectionSummary'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { RestaurantCard } from '../components/destination/RestaurantCard'
import { useBudgetEstimate } from '../hooks/useBudgetEstimate'
import { useOnce } from '../hooks/useOnce'
import { fetchAttractions } from '../services/api/attractions'
import { fetchBudgetConfig } from '../services/api/budget'
import { fetchDestinations } from '../services/api/destinations'
import { fetchHotels } from '../services/api/hotels'
import { fetchRestaurants } from '../services/api/restaurants'
import type { Attraction, BudgetCalculateInput, FoodPlan, FoodPlanLevel, Hotel } from '../types/api'
import { formatINR } from '../utils/format'
import { requiredRooms } from '../utils/tripMath'

const MAX_COMPARE_HOTELS = 3

/** Keeps the planner usable while the config endpoint is loading. */
const FALLBACK_FOOD_PLANS: FoodPlan[] = [
  {
    id: 'budget',
    name: 'Budget',
    perPersonPerDay: 0,
    description: 'Save on meals with local eateries and simple, filling food.',
  },
  {
    id: 'standard',
    name: 'Standard',
    perPersonPerDay: 0,
    description: 'A balanced mix of cafés and mid-range restaurants.',
  },
  {
    id: 'premium',
    name: 'Premium',
    perPersonPerDay: 0,
    description: 'Dine comfortably in top-rated restaurants throughout the trip.',
  },
]

/** Parses an integer input, returning null for text or decimals. */
function integerFrom(value: string): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) ? parsed : null
}

/** Parses a finite-number input, returning null for text. */
function numberFrom(value: string): number | null {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Phase 4 hub: a stepped trip-planning workflow with live, budget-aware
 * estimates backed by the Phase 3 budget API (backend = source of truth).
 */
export function BudgetPage() {
  // --- Trip selections ----------------------------------------------------
  const [step, setStep] = useState(1)
  const [maxReached, setMaxReached] = useState(1)
  const [destinationId, setDestinationId] = useState('')
  const [travelersInput, setTravelersInput] = useState('2')
  const [daysInput, setDaysInput] = useState('3')
  const [budgetInput, setBudgetInput] = useState('30000')
  const [hotelId, setHotelId] = useState('')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [foodPlan, setFoodPlan] = useState<FoodPlanLevel>('standard')
  const [transportInput, setTransportInput] = useState('')
  const [miscInput, setMiscInput] = useState('')
  const [selectedAttractions, setSelectedAttractions] = useState<string[]>([])

  // --- Data ---------------------------------------------------------------
  const loadConfig = useCallback(() => fetchBudgetConfig(), [])
  const config = useOnce(loadConfig)
  const foodPlans = config.data?.foodPlans ?? FALLBACK_FOOD_PLANS

  const loadDestinations = useCallback(
    () => fetchDestinations({ limit: 50 }).then((paginated) => paginated.data),
    [],
  )
  const destinations = useOnce(loadDestinations)

  const loadHotels = useCallback(
    () =>
      destinationId
        ? fetchHotels({ destination: destinationId, limit: 50 }).then((paginated) => paginated.data)
        : Promise.resolve<Hotel[]>([]),
    [destinationId],
  )
  const hotels = useOnce(loadHotels)

  const loadAttractions = useCallback(
    () =>
      destinationId
        ? fetchAttractions({ destination: destinationId, limit: 50 }).then(
            (paginated) => paginated.data,
          )
        : Promise.resolve<Attraction[]>([]),
    [destinationId],
  )
  const attractions = useOnce(loadAttractions)

  const loadRestaurants = useCallback(
    () =>
      destinationId
        ? fetchRestaurants({ destination: destinationId, limit: 8 }).then(
            (paginated) => paginated.data,
          )
        : Promise.resolve([]),
    [destinationId],
  )
  const restaurants = useOnce(loadRestaurants)

  // --- Derived values ------------------------------------------------------
  const travelers = integerFrom(travelersInput) ?? 0
  const days = integerFrom(daysInput) ?? 0
  const roomsNeeded = travelers >= 1 ? requiredRooms(travelers) : 0

  const destinationName =
    destinations.data?.find((destination) => destination._id === destinationId)?.name ?? null
  const selectedHotelName =
    hotels.data?.find((hotel) => hotel._id === hotelId)?.name ?? null
  const comparedHotels = (hotels.data ?? []).filter((hotel) => compareIds.includes(hotel._id))

  const activePlan = foodPlans.find((plan) => plan.id === foodPlan) ?? foodPlans[0]
  const foodPlanName = activePlan?.name ?? 'Standard'
  const foodPlanRate = config.data ? (activePlan?.perPersonPerDay ?? null) : null
  const foodEstimate =
    travelers >= 1 && days >= 1 && foodPlanRate != null ? travelers * days * foodPlanRate : null

  // --- Live estimate (backend as source of truth) --------------------------
  function buildPayload(): BudgetCalculateInput | null {
    if (!destinationId) return null
    if (travelersInput.trim() === '' || daysInput.trim() === '' || budgetInput.trim() === '') {
      return null
    }
    const budget = numberFrom(budgetInput)
    if (travelers < 1 || days < 1 || budget === null || budget < 0) return null

    let transportBudget: number | undefined
    if (transportInput.trim() !== '') {
      const parsed = numberFrom(transportInput)
      if (parsed === null || parsed < 0) return null
      transportBudget = parsed
    }

    let miscellaneousPercentage: number | undefined
    if (miscInput.trim() !== '') {
      const parsed = numberFrom(miscInput)
      if (parsed === null || parsed < 0 || parsed > 100) return null
      miscellaneousPercentage = parsed
    }

    return {
      budget,
      travelers,
      days,
      hotelId: hotelId || null,
      foodPlan,
      attractionIds: selectedAttractions,
      transportBudget,
      miscellaneousPercentage,
    }
  }

  const payload = buildPayload()
  const { estimate, loading, error, refresh } = useBudgetEstimate(payload)

  // --- Interactions ---------------------------------------------------------
  function handleDestinationChange(event: ChangeEvent<HTMLSelectElement>) {
    setDestinationId(event.target.value)
    setHotelId('')
    setCompareIds([])
    setSelectedAttractions([])
  }

  function toggleCompare(id: string) {
    setCompareIds((current) => {
      if (current.includes(id)) return current.filter((compared) => compared !== id)
      if (current.length >= MAX_COMPARE_HOTELS) return current
      return [...current, id]
    })
  }

  function removeFromCompare(id: string) {
    setCompareIds((current) => current.filter((compared) => compared !== id))
  }

  function toggleAttraction(id: string) {
    setSelectedAttractions((current) =>
      current.includes(id) ? current.filter((selected) => selected !== id) : [...current, id],
    )
  }

  function nextStep() {
    if (step >= 5) return
    const next = step + 1
    setStep(next)
    setMaxReached((current) => Math.max(current, next))
  }

  function goToStep(target: number) {
    if (target <= maxReached) setStep(target)
  }

  const canProceed = step !== 1 || destinationId !== ''

  return (
    <section className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Plan your trip</h1>
        <p className="mt-1 text-slate-600">
          Compare stays, pick a food plan and attractions, and watch the budget update live.
        </p>
      </div>

      <StepNav current={step} maxReached={maxReached} onNavigate={goToStep} />

      <div
        className={`grid items-start gap-8 ${step < 5 ? 'lg:grid-cols-[1fr_340px]' : 'lg:grid-cols-1'}`}
      >
        <div className="flex flex-col gap-6">
          {/* Step 1 — Trip details */}
          {step === 1 ? (
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Destination
                </label>
                <select
                  value={destinationId}
                  onChange={handleDestinationChange}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                >
                  <option value="">Select a destination...</option>
                  {destinations.phase === 'loading' ? <option disabled>Loading...</option> : null}
                  {(destinations.data ?? []).map((destination) => (
                    <option key={destination._id} value={destination._id}>
                      {destination.name} · {destination.city}, {destination.country}
                    </option>
                  ))}
                </select>
                {destinations.phase === 'error' ? (
                  <p className="mt-2 text-xs text-rose-600">Unable to load destinations.</p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <NumberField
                  label="Travelers"
                  value={travelersInput}
                  onChange={setTravelersInput}
                  min={1}
                  step="1"
                  hint={travelers >= 1 ? `${roomsNeeded} room(s) needed` : undefined}
                />
                <NumberField
                  label="Days"
                  value={daysInput}
                  onChange={setDaysInput}
                  min={1}
                  step="1"
                  suffix="days"
                />
                <NumberField
                  label="Total budget"
                  value={budgetInput}
                  onChange={setBudgetInput}
                  min={0}
                  step="100"
                  suffix="₹"
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Optional cost adjustments
                </p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <NumberField
                    label="Estimated transport"
                    value={transportInput}
                    onChange={setTransportInput}
                    min={0}
                    step="100"
                    suffix="₹"
                    hint={
                      config.data
                        ? `Blank uses the default of ${formatINR(config.data.defaultTransportBudget)}.`
                        : 'Blank uses the backend default.'
                    }
                  />
                  <NumberField
                    label="Miscellaneous costs"
                    value={miscInput}
                    onChange={setMiscInput}
                    min={0}
                    max={100}
                    step="1"
                    suffix="%"
                    hint={
                      config.data
                        ? `Blank uses the default of ${config.data.defaultMiscellaneousPercentage}% of subtotal.`
                        : 'Blank uses the backend default.'
                    }
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* Step 2 — Stay */}
          {step === 2 ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900">Choose your stay</h2>
                {travelers >= 1 ? (
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
                    {roomsNeeded} room(s) needed for {travelers} traveler(s)
                  </span>
                ) : null}
              </div>

              {!destinationId ? (
                <EmptyState
                  title="Choose a destination first"
                  description="Pick your destination in Step 1 to see available hotels."
                />
              ) : null}

              {destinationId && hotels.phase === 'loading' ? (
                <LoadingState label="Loading hotels..." />
              ) : null}

              {destinationId && hotels.phase === 'error' ? (
                <ErrorState
                  message="Unable to load hotels for this destination."
                  onRetry={hotels.reload}
                />
              ) : null}

              {destinationId && hotels.phase === 'ready' && (hotels.data ?? []).length === 0 ? (
                <EmptyState
                  title="No hotels listed here yet"
                  description="Try a different destination."
                />
              ) : null}

              {comparedHotels.length >= 2 ? (
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold text-slate-700">Compare hotels</h3>
                  <HotelComparison
                    hotels={comparedHotels}
                    travelers={travelers}
                    days={days}
                    selectedHotelId={hotelId}
                    onSelect={setHotelId}
                    onRemove={removeFromCompare}
                  />
                </div>
              ) : null}

              {(hotels.data ?? []).length > 0 ? (
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold text-slate-700">
                    Available hotels
                    {compareIds.length > 0 ? (
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        · {compareIds.length}/{MAX_COMPARE_HOTELS} in comparison
                      </span>
                    ) : null}
                  </h3>
                  <HotelSelector
                    hotels={hotels.data ?? []}
                    selectedHotelId={hotelId}
                    travelers={travelers}
                    days={days}
                    compareIds={compareIds}
                    maxCompare={MAX_COMPARE_HOTELS}
                    onToggleCompare={toggleCompare}
                    onSelect={setHotelId}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Step 3 — Food */}
          {step === 3 ? (
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Pick a food plan</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Plans come from the backend configuration and cover a full day of meals per
                  person.
                </p>
              </div>
              <FoodPlanSelector foodPlans={foodPlans} selectedId={foodPlan} onSelect={setFoodPlan} />
              {foodEstimate != null && travelers >= 1 && days >= 1 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  Food estimate: {travelers} travelers × {days} days ×{' '}
                  {foodPlanRate != null ? formatINR(foodPlanRate) : '—'} / person / day ≈{' '}
                  <span className="font-semibold text-slate-900">{formatINR(foodEstimate)}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Step 4 — Attractions */}
          {step === 4 ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Choose attractions</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Select as many as you like — entry fees are taken from the database.
                  </p>
                </div>
                {selectedAttractions.length > 0 ? (
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
                    {selectedAttractions.length} selected
                  </span>
                ) : null}
              </div>

              {!destinationId ? (
                <EmptyState
                  title="Choose a destination first"
                  description="Pick your destination in Step 1 to see attractions."
                />
              ) : null}

              {destinationId && attractions.phase === 'loading' ? (
                <LoadingState label="Loading attractions..." />
              ) : null}

              {destinationId && attractions.phase === 'error' ? (
                <ErrorState
                  message="Unable to load attractions for this destination."
                  onRetry={attractions.reload}
                />
              ) : null}

              {destinationId && attractions.phase === 'ready' && (attractions.data ?? []).length === 0 ? (
                <EmptyState
                  title="No attractions listed here yet"
                  description="Try a different destination."
                />
              ) : null}

              {(attractions.data ?? []).length > 0 ? (
                <AttractionSelector
                  attractions={attractions.data ?? []}
                  selectedIds={selectedAttractions}
                  onToggle={toggleAttraction}
                  travelers={travelers}
                />
              ) : null}
            </div>
          ) : null}

          {/* Step 5 — Trip summary */}
          {step === 5 ? (
            <div className="flex flex-col gap-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Trip summary</h2>
                <p className="mt-1 text-slate-600">
                  Review your selections and remaining budget before finalizing.
                </p>
              </div>

              {payload ? (
                <TripSelectionSummary
                  destinationName={destinationName}
                  input={payload}
                  estimate={estimate}
                  loading={loading}
                  error={error}
                  onRefresh={refresh}
                  selectedHotelName={selectedHotelName}
                  foodPlanName={foodPlanName}
                  foodPlanRate={foodPlanRate}
                />
              ) : (
                <EmptyState
                  title="Complete the trip details"
                  description="Go back to Step 1 and finish the required fields to preview your summary."
                />
              )}

              <div className="flex flex-col gap-3">
                <h3 className="text-base font-semibold text-slate-900">Places to eat nearby</h3>
                {destinationId ? null : (
                  <EmptyState
                    title="No destination selected"
                    description="Choose a destination to see supporting restaurant suggestions."
                  />
                )}
                {destinationId && restaurants.phase === 'loading' ? (
                  <LoadingState label="Loading restaurants..." />
                ) : null}
                {destinationId && restaurants.phase === 'error' ? (
                  <ErrorState
                    message="Unable to load restaurants."
                    onRetry={restaurants.reload}
                  />
                ) : null}
                {destinationId &&
                restaurants.phase === 'ready' &&
                (restaurants.data ?? []).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
                    No restaurants listed for this destination yet.
                  </p>
                ) : null}
                {(restaurants.data ?? []).length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {restaurants.data?.map((restaurant) => (
                      <RestaurantCard key={restaurant._id} restaurant={restaurant} />
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-5 py-4">
                <p className="text-sm text-sky-800">
                  Selections are ready. Run them through the Smart trip optimizer to find the
                  highest-rated stay and food plan combination for your budget.
                </p>
                <Link
                  to="/plan"
                  className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
                >
                  Open the optimizer
                </Link>
              </div>
            </div>
          ) : null}

          {/* Step navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(current - 1, 1))}
              disabled={step === 1}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              ← Back
            </button>
            <div className="flex items-center gap-3">
              {step === 1 && !destinationId ? (
                <p className="text-sm text-slate-500">Choose a destination to continue.</p>
              ) : null}
              {step < 5 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!canProceed}
                  className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Next step →
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Live summary sidebar (steps 1–4) */}
        {step < 5 ? (
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
            {payload ? (
              <TripSelectionSummary
                destinationName={destinationName}
                input={payload}
                estimate={estimate}
                loading={loading}
                error={error}
                onRefresh={refresh}
                selectedHotelName={selectedHotelName}
                foodPlanName={foodPlanName}
                foodPlanRate={foodPlanRate}
              />
            ) : (
              <EmptyState
                title="No estimate yet"
                description="Choose a destination and enter the trip details to preview your selections live."
              />
            )}
          </aside>
        ) : null}
      </div>
    </section>
  )
}