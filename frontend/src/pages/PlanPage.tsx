import { useCallback, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { AttractionSelector } from '../components/budget/AttractionSelector'
import { FoodPlanSelector } from '../components/budget/FoodPlanSelector'
import { NumberField } from '../components/budget/NumberField'
import { StepNav } from '../components/budget/StepNav'
import { OptimizerRecommendationCard } from '../components/optimizer/OptimizerRecommendationCard'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { useOnce } from '../hooks/useOnce'
import { fetchAttractions } from '../services/api/attractions'
import { fetchBudgetConfig } from '../services/api/budget'
import { fetchDestinations } from '../services/api/destinations'
import { optimizeTrip } from '../services/api/optimizer'
import { createTrip } from '../services/api/trips'
import type {
  FoodPlan,
  FoodPlanLevel,
  OptimizerPlan,
  OptimizerResponse,
} from '../types/api'
import { errorMessage } from '../utils/error'
import { formatINR } from '../utils/format'
import { requiredRooms } from '../utils/tripMath'

const STEPS = ['Requirements', 'Optional attractions', 'Optimized plans']

/** Keeps the planner usable while the config endpoint is loading. */
const FALLBACK_FOOD_PLANS: FoodPlan[] = [
  { id: 'budget', name: 'Budget', perPersonPerDay: 0, description: 'Save on meals with local eateries.' },
  { id: 'standard', name: 'Standard', perPersonPerDay: 0, description: 'A balanced mix of cafés and restaurants.' },
  { id: 'premium', name: 'Premium', perPersonPerDay: 0, description: 'Dine comfortably throughout the trip.' },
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

/** Stable identity of a plan across re-optimization runs. */
function planKey(plan: OptimizerPlan): string {
  return `${plan.hotel._id}:${plan.foodPlan.id}:${plan.attractions
    .map((attraction) => attraction._id)
    .join(',')}`
}

/**
 * Phase 5: the Smart Trip Optimizer. Gathers trip requirements (and optional
 * pinned attractions), then asks the backend to evaluate hotel × food-plan ×
 * attraction combinations against the budget using its deterministic rules.
 */
export function PlanPage() {
  // --- Trip requirements ----------------------------------------------------
  const [step, setStep] = useState(1)
  const [maxReached, setMaxReached] = useState(1)
  const [destinationId, setDestinationId] = useState('')
  const [startingLocation, setStartingLocation] = useState('')
  const [travelersInput, setTravelersInput] = useState('2')
  const [daysInput, setDaysInput] = useState('3')
  const [budgetInput, setBudgetInput] = useState('30000')
  const [foodPlan, setFoodPlan] = useState<FoodPlanLevel | null>(null)
  const [transportInput, setTransportInput] = useState('')
  const [selectedAttractions, setSelectedAttractions] = useState<string[]>([])

  // --- Optimizer state -------------------------------------------------------
  const [optimizing, setOptimizing] = useState(false)
  const [optimizeError, setOptimizeError] = useState<string | null>(null)
  const [result, setResult] = useState<OptimizerResponse | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)

  // --- Data -------------------------------------------------------------------
  const loadConfig = useCallback(() => fetchBudgetConfig(), [])
  const config = useOnce(loadConfig)
  const foodPlans = config.data?.foodPlans ?? FALLBACK_FOOD_PLANS

  const loadDestinations = useCallback(
    () => fetchDestinations({ limit: 50 }).then((paginated) => paginated.data),
    [],
  )
  const destinations = useOnce(loadDestinations)

  const loadAttractions = useCallback(
    () =>
      destinationId
        ? fetchAttractions({ destination: destinationId, limit: 50 }).then(
            (paginated) => paginated.data,
          )
        : Promise.resolve([]),
    [destinationId],
  )
  const attractions = useOnce(loadAttractions)

  // --- Derived values ---------------------------------------------------------
  const travelers = integerFrom(travelersInput) ?? 0
  const days = integerFrom(daysInput) ?? 0
  const budget = numberFrom(budgetInput) ?? null
  const roomsNeeded = travelers >= 1 ? requiredRooms(travelers) : 0

  const destinationName =
    destinations.data?.find((destination) => destination._id === destinationId)?.name ?? null

  const canOptimize =
    destinationId !== '' && travelers >= 1 && days >= 1 && budget !== null && budget >= 0

  // --- Interactions ------------------------------------------------------------
  function handleDestinationChange(event: ChangeEvent<HTMLSelectElement>) {
    setDestinationId(event.target.value)
    setSelectedAttractions([])
    setResult(null)
    setSelectedPlanId(null)
    setOptimizeError(null)
    setSaveState('idle')
    setSaveError(null)
  }

  function toggleAttraction(id: string) {
    setSelectedAttractions((current) =>
      current.includes(id) ? current.filter((selected) => selected !== id) : [...current, id],
    )
  }

  function nextStep() {
    if (step >= STEPS.length) return
    const next = step + 1
    setStep(next)
    setMaxReached((current) => Math.max(current, next))
  }

  function goToStep(target: number) {
    if (target <= maxReached) setStep(target)
  }

  async function handleOptimize() {
    if (!canOptimize || optimizing) return

    let transportBudget: number | undefined
    if (transportInput.trim() !== '') {
      const parsed = numberFrom(transportInput)
      if (parsed === null || parsed < 0) return
      transportBudget = parsed
    }

    setOptimizing(true)
    setOptimizeError(null)
    setResult(null)
    setSelectedPlanId(null)
    setSaveState('idle')
    setSaveError(null)
    try {
      const response = await optimizeTrip({
        destinationId,
        startingLocation: startingLocation.trim() !== '' ? startingLocation.trim() : undefined,
        travelers,
        days,
        totalBudget: budget as number,
        foodPlan,
        transportBudget,
        selectedAttractionIds: selectedAttractions,
        preferences: [],
      })
      setResult(response)
      setSelectedPlanId(response.recommendations[0] ? planKey(response.recommendations[0]) : null)
    } catch (reason: unknown) {
      setOptimizeError(errorMessage(reason))
    } finally {
      setOptimizing(false)
    }
  }

  function selectPlan(plan: OptimizerPlan) {
    setSelectedPlanId(planKey(plan))
    setSaveState('idle')
    setSaveError(null)
  }

  const selectedPlan =
    result?.recommendations.find((plan) => planKey(plan) === selectedPlanId) ??
    result?.recommendations[0] ??
    null

  async function handleSave() {
    if (!result || !selectedPlan) return
    setSaveState('saving')
    setSaveError(null)
    try {
      await createTrip({
        startingLocation:
          startingLocation.trim() !== '' ? startingLocation.trim() : 'Not specified',
        destination: result.input.destinationId,
        travelers: result.input.travelers,
        budget: result.input.totalBudget,
        days: result.input.days,
        preferences: result.input.preferences,
        foodPlan: selectedPlan.foodPlan.id,
        numberOfRooms: selectedPlan.rooms,
        numberOfNights: selectedPlan.nights > 0 ? selectedPlan.nights : undefined,
        selectedHotel: selectedPlan.hotel._id,
        selectedRestaurants: [],
        selectedAttractions: selectedPlan.attractions.map((attraction) => attraction._id),
      })
      setSaveState('saved')
    } catch (reason: unknown) {
      setSaveError(errorMessage(reason))
      setSaveState('idle')
    }
  }

  const recommendations = result?.recommendations ?? []

  return (
    <section className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Smart trip optimizer</h1>
        <p className="mt-1 text-slate-600">
          Enter your requirements and let the optimizer rank hotel, food and attraction
          combinations that fit your budget — no hidden heuristics, just transparent rules.
        </p>
      </div>

      <StepNav current={step} maxReached={maxReached} onNavigate={goToStep} steps={STEPS} />

      {/* Step 1 — Requirements */}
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

          <div className="flex flex-col gap-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Starting location <span className="font-normal normal-case text-slate-400">(optional)</span>
            </label>
            <input
              type="text"
              value={startingLocation}
              onChange={(event) => setStartingLocation(event.target.value)}
              placeholder="e.g. Mumbai"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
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

          <div className="border-t border-slate-100 pt-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Food plan</h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose a fixed plan or let the optimizer weigh all of them.
              </p>
            </div>
            <div className="mt-4">
              <FoodPlanSelector
                foodPlans={foodPlans}
                selectedId={foodPlan}
                onSelect={setFoodPlan}
                showAnyOption
                onSelectAny={() => setFoodPlan(null)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Step 2 — Optional pinned attractions */}
      {step === 2 ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Pin attractions (optional)</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pin the must-see spots and the optimizer will build plans around them. Leave empty
                to let it pick a balanced set.
              </p>
            </div>
            {selectedAttractions.length > 0 ? (
              <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
                {selectedAttractions.length} pinned
              </span>
            ) : null}
          </div>

          {!destinationId ? (
            <EmptyState
              title="Choose a destination first"
              description="Go back to Step 1 and pick a destination to see its attractions."
            />
          ) : null}

          {destinationId && attractions.phase === 'loading' ? (
            <LoadingState label="Loading attractions..." />
          ) : null}

          {destinationId && attractions.phase === 'error' ? (
            <ErrorState message="Unable to load attractions." onRetry={attractions.reload} />
          ) : null}

          {destinationId && attractions.phase === 'ready' && (attractions.data ?? []).length === 0 ? (
            <EmptyState
              title="No attractions listed here yet"
              description="The optimizer will still find you a great plan — just continue."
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

      {/* Step 3 — Optimizer results */}
      {step === 3 ? (
        <div className="flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Optimized plans</h2>
            <p className="mt-1 text-sm text-slate-500">
              The backend evaluates every eligible hotel × food-plan × attraction combination and
              returns the top {3} fits. Scores combine budget fit, hotel rating and attraction
              coverage.
            </p>
          </div>

          {optimizing ? <LoadingState label="Evaluating combinations with the optimizer..." /> : null}

          {!optimizing && optimizeError ? (
            <ErrorState message={optimizeError} onRetry={handleOptimize} />
          ) : null}

          {!optimizing && !optimizeError && !result ? (
            <EmptyState
              title="Run the optimizer to see your options"
              description="Review your requirements, then press the button below. Results are deterministic — the same input always returns the same plans."
              action={
                <button
                  type="button"
                  onClick={handleOptimize}
                  disabled={!canOptimize}
                  className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Run the optimizer
                </button>
              }
            />
          ) : null}

          {!optimizing && result ? (
            <>
              {result.summary.feasible ? (
                <div className="flex flex-col gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
                  <p className="text-sm font-semibold text-emerald-800">
                    {recommendations.length} plan
                    {recommendations.length === 1 ? '' : 's'} fit within your budget.
                  </p>
                  <p className="text-sm text-emerald-700">
                    {result.summary.candidatesEvaluated} combinations evaluated · cheapest total{' '}
                    {result.summary.minTotalCost != null
                      ? formatINR(result.summary.minTotalCost)
                      : '—'}
                    {destinationName ? ` · ${destinationName}` : ''}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
                  <p className="text-sm font-semibold text-amber-800">No plan fits your budget yet.</p>
                  <p className="text-sm text-amber-700">
                    {result.summary.message ?? 'Try increasing your budget or relaxing selections.'}
                  </p>
                </div>
              )}

              {recommendations.length > 0 ? (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    {recommendations.map((plan) => (
                      <OptimizerRecommendationCard
                        key={planKey(plan)}
                        plan={plan}
                        isSelected={planKey(plan) === selectedPlanId}
                        onSelect={selectPlan}
                      />
                    ))}
                  </div>

                  {recommendations.length > 1 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                      <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Plan</th>
                            <th className="px-4 py-3">Hotel</th>
                            <th className="px-4 py-3">Food</th>
                            <th className="px-4 py-3">Attractions</th>
                            <th className="px-4 py-3 text-right">Total</th>
                            <th className="px-4 py-3 text-right">Per person</th>
                            <th className="px-4 py-3 text-right">Remaining</th>
                            <th className="px-4 py-3 text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recommendations.map((plan) => (
                            <tr
                              key={planKey(plan)}
                              className={`transition-colors ${
                                planKey(plan) === selectedPlanId ? 'bg-sky-50' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {plan.rank === 1 ? 'Best fit' : `#${plan.rank}`}
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-medium text-slate-900">{plan.hotel.name}</span>
                                <span className="ml-1 text-xs text-slate-500">
                                  {plan.hotel.rating.toFixed(1)} ★
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{plan.foodPlan.name}</td>
                              <td className="px-4 py-3 text-slate-600">
                                {plan.attractions.length > 0
                                  ? plan.attractions.map((attraction) => attraction.name).join(', ')
                                  : 'None'}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-slate-900">
                                {formatINR(plan.breakdown.total)}
                              </td>
                              <td className="px-4 py-3 text-right text-slate-600">
                                {formatINR(plan.perPerson)}
                              </td>
                              <td className="px-4 py-3 text-right text-emerald-600">
                                {formatINR(plan.remainingBudget)}
                              </td>
                              <td className="px-4 py-3 text-right text-sky-700">
                                {plan.score.toFixed(1)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}

                  {selectedPlan ? (
                    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="text-base font-semibold text-slate-900">Finalize your plan</h3>
                      <p className="text-sm text-slate-600">
                        Saving{' '}
                        <span className="font-semibold text-slate-900">{selectedPlan.hotel.name}</span>{' '}
                        with {selectedPlan.foodPlan.name} food, {selectedPlan.rooms} room(s) and{' '}
                        {selectedPlan.attractions.length} attraction(s) for {result.input.travelers}{' '}
                        traveler(s) over {result.input.days} day(s).
                      </p>
                      {selectedPlan.nights === 0 ? (
                        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                          This is a one-day trip, so the plan stores no overnight stay.
                        </p>
                      ) : null}
                      {saveError ? (
                        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                          {saveError}
                        </p>
                      ) : null}
                      {saveState === 'saved' ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                            Trip saved! You can review it under My Trips.
                          </p>
                          <Link
                            to="/my-trips"
                            className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                          >
                            View saved trips
                          </Link>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSave}
                          disabled={saveState === 'saving'}
                          className="w-fit rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {saveState === 'saving' ? 'Saving...' : 'Save this plan as a trip'}
                        </button>
                      )}
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleOptimize}
                    disabled={optimizing}
                    className="w-fit rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Run the optimizer again
                  </button>
                </div>
              ) : null}
            </>
          ) : null}

          {!optimizing && !result && !optimizeError && !canOptimize ? (
            <p className="text-sm text-slate-500">
              Complete the requirements in Step 1 (destination, travelers, days and budget) to run
              the optimizer.
            </p>
          ) : null}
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
          {step < STEPS.length ? (
            <button
              type="button"
              onClick={nextStep}
              disabled={!destinationId}
              className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Next step →
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}