import { useCallback, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
import { createTrip } from '../services/api/trips'
import type { Attraction, BudgetCalculateInput, FoodPlan, FoodPlanLevel, Hotel } from '../types/api'
import { errorMessage } from '../utils/error'
import { parseBudgetParams } from '../utils/flowParams'
import { formatINR } from '../utils/format'
import { requiredRooms, tripNights } from '../utils/tripMath'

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
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [flowInitial] = useState(() => parseBudgetParams(searchParams))
  const [step, setStep] = useState(1)
  const [maxReached, setMaxReached] = useState(1)
  const [destinationId, setDestinationId] = useState(flowInitial.destination)
  const [startingLocation, setStartingLocation] = useState(flowInitial.start)
  const [travelersInput, setTravelersInput] = useState(String(flowInitial.travelers))
  const [daysInput, setDaysInput] = useState(String(flowInitial.days))
  const [budgetInput, setBudgetInput] = useState(String(flowInitial.budget))
  const [hotelId, setHotelId] = useState(flowInitial.hotel)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [foodPlan, setFoodPlan] = useState<FoodPlanLevel>(flowInitial.food)
  const [transportInput, setTransportInput] = useState(
    flowInitial.transport != null ? String(flowInitial.transport) : '',
  )
  const [miscInput, setMiscInput] = useState(flowInitial.misc != null ? String(flowInitial.misc) : '')
  const [selectedAttractions, setSelectedAttractions] = useState(flowInitial.attractions)
  const [confirming, setConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)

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
  const selectionsFinalized = payload !== null && hotelId !== ''
  const canConfirm = payload !== null && !confirming

  async function handleConfirm() {
    if (!payload || !destinationId || confirming) return
    setConfirming(true)
    setConfirmError(null)
    try {
      const trip = await createTrip({
        startingLocation: startingLocation.trim() !== '' ? startingLocation.trim() : 'Not specified',
        destination: destinationId,
        travelers,
        budget: payload.budget,
        days,
        preferences: [],
        foodPlan,
        numberOfRooms: requiredRooms(travelers),
        numberOfNights: tripNights(days) > 0 ? tripNights(days) : undefined,
        selectedHotel: hotelId || undefined,
        selectedRestaurants: [],
        selectedAttractions,
      })
      navigate(`/itinerary?trip=${trip._id}`)
    } catch (reason: unknown) {
      setConfirmError(errorMessage(reason))
    } finally {
      setConfirming(false)
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <span className="eyebrow text-sky-600">Transparent budgeting</span>
        <h1 className="page-title">Plan your trip</h1>
        <p className="page-subtitle">
          Compare stays, pick a food plan and attractions, and watch the budget update live —
          every figure comes from the backend budget rules.
        </p>
      </div>

      <StepNav current={step} maxReached={maxReached} onNavigate={goToStep} />

      <div
        className={`grid items-start gap-8 ${step < 5 ? 'lg:grid-cols-[1fr_360px]' : 'lg:grid-cols-1'}`}
      >
        <div className="flex flex-col gap-6">
          {/* Step 1 — Trip details */}
          {step === 1 ? (
            <div className="card flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1.5">
                <label className="label" htmlFor="budget-destination">
                  Destination
                </label>
                <select
                  id="budget-destination"
                  value={destinationId}
                  onChange={handleDestinationChange}
                  className="select"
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
                  <p className="text-xs text-rose-600">Unable to load destinations.</p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="label" htmlFor="budget-start">
                  Starting location <span className="font-normal normal-case text-slate-400">(optional)</span>
                </label>
                <input
                  id="budget-start"
                  type="text"
                  value={startingLocation}
                  onChange={(event) => setStartingLocation(event.target.value)}
                  placeholder="e.g. Mumbai"
                  className="input"
                />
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

              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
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
              <div className="card flex flex-wrap items-center justify-between gap-3 p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Choose your stay
                  </h2>
                  <p className="text-sm text-slate-500">
                    Select a hotel that fits your group size and budget.
                  </p>
                </div>
                {travelers >= 1 ? (
                  <span className="badge badge-sky">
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
                <EmptyState title="No hotels listed here yet" description="Try a different destination." />
              ) : null}

              {comparedHotels.length >= 2 ? (
                <div className="flex flex-col gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">Compare hotels</h3>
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
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Available hotels
                    {compareIds.length > 0 ? (
                      <span className="ml-2 text-sm font-normal text-slate-400">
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
            <div className="card flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-base font-bold text-slate-900">Pick a food plan</h2>
                <p className="text-sm text-slate-500">
                  Plans come from the backend configuration and cover a full day of meals per
                  person.
                </p>
              </div>
              <FoodPlanSelector foodPlans={foodPlans} selectedId={foodPlan} onSelect={setFoodPlan} />
              {foodEstimate != null && travelers >= 1 && days >= 1 ? (
                <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
                  Food estimate: {travelers} travelers × {days} days ×{' '}
                  {foodPlanRate != null ? formatINR(foodPlanRate) : '—'} / person / day ≈{' '}
                  <span className="font-bold text-slate-900">{formatINR(foodEstimate)}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Step 4 — Attractions */}
          {step === 4 ? (
            <div className="flex flex-col gap-4">
              <div className="card flex flex-wrap items-center justify-between gap-3 p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Choose attractions
                  </h2>
                  <p className="text-sm text-slate-500">
                    Select as many as you like — entry fees are taken from the database.
                  </p>
                </div>
                {selectedAttractions.length > 0 ? (
                  <span className="badge badge-sky">{selectedAttractions.length} selected</span>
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
              <div className="flex flex-col items-start gap-1.5">
                <span className="eyebrow text-sky-600">Almost there</span>
                <h2 className="section-heading">Trip summary</h2>
                <p className="text-sm text-slate-500">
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
                  finalized={selectionsFinalized}
                  estimateLabel="Estimate — choose a stay to finalise"
                />
              ) : (
                <EmptyState
                  title="Complete the trip details"
                  description="Go back to Step 1 and finish the required fields to preview your summary."
                />
              )}

              <div className="flex flex-col gap-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Places to eat nearby
                </h3>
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
                  <ErrorState message="Unable to load restaurants." onRetry={restaurants.reload} />
                ) : null}
                {destinationId &&
                restaurants.phase === 'ready' &&
                (restaurants.data ?? []).length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 shadow-sm">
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

              <div className="card gap-4 border-sky-200 bg-gradient-to-br from-sky-50 to-white p-6">
                <p className="text-sm leading-relaxed text-sky-800">
                  Your selections are set. Confirm to save this trip and open the AI itinerary
                  planner — the budget above is your final estimate.
                </p>
                {confirmError ? (
                  <p className="text-sm font-medium text-rose-700">{confirmError}</p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={!canConfirm}
                    className="btn btn-primary"
                  >
                    {confirming ? 'Saving trip...' : 'Confirm & generate itinerary'}
                  </button>
                  <Link to="/plan" className="btn btn-secondary">
                    Open the optimizer
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          {/* Step navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(current - 1, 1))}
              disabled={step === 1}
              className="btn btn-secondary"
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
                  className="btn btn-primary"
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
                estimateLabel="Live estimate"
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
