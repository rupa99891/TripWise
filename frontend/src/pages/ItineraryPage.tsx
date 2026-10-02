import { useCallback, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ItineraryDay } from '../components/itinerary/ItineraryDay'
import { ItineraryGeneratorForm } from '../components/itinerary/ItineraryGeneratorForm'
import type { ItineraryGeneratorPreferences } from '../components/itinerary/ItineraryGeneratorForm'
import { ItinerarySummary } from '../components/itinerary/ItinerarySummary'
import { ItineraryTips } from '../components/itinerary/ItineraryTips'
import { TravelDistanceCard } from '../components/travel/TravelDistanceCard'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { useOnce } from '../hooks/useOnce'
import { fetchAttractions } from '../services/api/attractions'
import { generateItinerary } from '../services/api/itinerary'
import { fetchTrip, fetchTrips } from '../services/api/trips'
import { fetchTravelDistance } from '../services/api/travel'
import type { Attraction, GeneratedItinerary, Trip } from '../types/api'
import { errorMessage } from '../utils/error'
import { formatINR } from '../utils/format'

/**
 * Phase 6: the AI-powered itinerary planner. Pick a saved trip, optionally
 * personalize the plan, and request a day-wise itinerary. The backend only
 * arranges verified facts, so nothing fictional can ever reach this page.
 */
export function ItineraryPage() {
  const [tripId, setTripId] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [saveNote, setSaveNote] = useState<string | null>(null)
  const [fresh, setFresh] = useState<GeneratedItinerary | null>(null)
  const [lastPreferences, setLastPreferences] = useState<ItineraryGeneratorPreferences>({})
  const [searchParams, setSearchParams] = useSearchParams()

  const loadTrips = useCallback(() => fetchTrips({ limit: 50 }).then((paginated) => paginated.data), [])
  const trips = useOnce(loadTrips)

  /**
   * A `?trip=<id>` deep link preselects a trip once it shows up in the list.
   * Selection stays in the URL until the user actively picks another trip.
   */
  const requestedTripId = searchParams.get('trip') ?? ''
  const requestedTripMatches =
    requestedTripId !== '' && (trips.data ?? []).some((trip) => trip._id === requestedTripId)
  const effectiveTripId = tripId !== '' ? tripId : requestedTripMatches ? requestedTripId : ''

  const loadTrip = useCallback(
    () => (effectiveTripId !== '' ? fetchTrip(effectiveTripId) : Promise.resolve(null)),
    [effectiveTripId],
  )
  const tripDetail = useOnce(loadTrip)
  const selectedTrip: Trip | null = tripDetail.data

  const loadAttractions = useCallback(
    () =>
      selectedTrip
        ? fetchAttractions({ destination: selectedTrip.destination, limit: 50 }).then(
            (paginated) => paginated.data,
          )
        : Promise.resolve([]),
    [selectedTrip],
  )
  const attractions = useOnce(loadAttractions)

  const loadTravelDistance = useCallback(
    () =>
      selectedTrip
        ? fetchTravelDistance({
            origin: selectedTrip.startingLocation,
            destination: selectedTrip.destination,
          })
        : Promise.resolve(null),
    [selectedTrip],
  )
  const travelDistance = useOnce(loadTravelDistance)

  const attractionNames = useMemo(
    () =>
      Object.fromEntries((attractions.data ?? []).map((attraction: Attraction) => [attraction._id, attraction.name])),
    [attractions.data],
  )

  const savedItinerary = selectedTrip?.generatedItinerary ?? null
  const displayItinerary = fresh ?? savedItinerary

  function handleTripChange(event: ChangeEvent<HTMLSelectElement>) {
    setTripId(event.target.value)
    const next = new URLSearchParams(searchParams)
    next.delete('trip')
    setSearchParams(next, { replace: true })
    setFresh(null)
    setGenerateError(null)
    setSaveNote(null)
    setLastPreferences({})
  }

  async function handleGenerate(preferences: ItineraryGeneratorPreferences) {
    if (!selectedTrip || generating) return
    setGenerating(true)
    setGenerateError(null)
    setSaveNote(null)
    setLastPreferences(preferences)
    try {
      const response = await generateItinerary({
        tripId: selectedTrip._id,
        preferences,
      })
      setFresh(response)
      setSaveNote('A new itinerary was generated and saved to this trip.')
    } catch (reason: unknown) {
      setGenerateError(errorMessage(reason))
    } finally {
      setGenerating(false)
    }
  }

  function retryGenerate() {
    void handleGenerate(lastPreferences)
  }

  return (
    <section className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">AI-powered itinerary</h1>
        <p className="mt-1 text-slate-600">
          Pick a saved trip and generate a personalized day-by-day plan. The AI arranges only what
          your trip already contains — every price, attraction and hotel stays verified.
        </p>
      </div>

      {/* Trip selector */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Trip to plan
        </label>
        {trips.phase === 'loading' ? (
          <p className="text-sm text-slate-500">Loading trips...</p>
        ) : null}
        {trips.phase === 'error' ? (
          <ErrorState message="Unable to load trips." onRetry={trips.reload} />
        ) : null}
        {trips.phase === 'ready' ? (
          <select
            value={effectiveTripId}
            onChange={handleTripChange}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          >
            <option value="">Select a trip...</option>
            {(trips.data ?? []).map((trip) => (
              <option key={trip._id} value={trip._id}>
                {trip.days} day(s) · {trip.travelers} traveler(s) · {formatINR(trip.budget)}
              </option>
            ))}
          </select>
        ) : null}
        {trips.phase === 'ready' && (trips.data ?? []).length === 0 ? (
          <p className="mt-1 text-sm text-rose-600">
            No saved trips yet — build one in the Smart trip optimizer first.
          </p>
        ) : null}
      </div>

      {/* Trip detail + generator */}
      {tripId !== '' || effectiveTripId !== '' ? (
        <div className="flex flex-col gap-6">
          {tripDetail.phase === 'loading' ? <LoadingState label="Loading trip..." /> : null}
          {tripDetail.phase === 'error' ? (
            <ErrorState message="Unable to load the selected trip." onRetry={tripDetail.reload} />
          ) : null}

          {tripDetail.phase === 'ready' && !selectedTrip ? (
            <ErrorState message="The selected trip no longer exists. Pick another one." />
          ) : null}

          {selectedTrip ? (
            <>
              {!displayItinerary ? (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-semibold text-slate-900">Selected trip</h2>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Travelers
                      </dt>
                      <dd className="font-medium text-slate-900">{selectedTrip.travelers}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Days
                      </dt>
                      <dd className="font-medium text-slate-900">{selectedTrip.days}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Budget
                      </dt>
                      <dd className="font-medium text-slate-900">
                        {formatINR(selectedTrip.budget)}
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Starting from
                      </dt>
                      <dd className="font-medium text-slate-900">
                        {selectedTrip.startingLocation}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              {travelDistance.phase === 'loading' ? (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Distance from {selectedTrip.startingLocation}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Measuring travel distance...</p>
                </div>
              ) : null}
              {travelDistance.phase === 'error' ? (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-sm text-slate-600">Travel distance is unavailable right now.</p>
                  <button
                    type="button"
                    onClick={travelDistance.reload}
                    className="text-xs font-semibold text-sky-600 transition-colors hover:text-sky-700"
                  >
                    Retry
                  </button>
                </div>
              ) : null}
              {travelDistance.phase === 'ready' && travelDistance.data ? (
                <TravelDistanceCard distance={travelDistance.data} />
              ) : null}

              <ItineraryGeneratorForm
                busy={generating}
                submitLabel={displayItinerary ? 'Regenerate itinerary' : 'Generate AI itinerary'}
                onSubmit={handleGenerate}
              />

              {generateError ? (
                <ErrorState message={generateError} onRetry={retryGenerate} />
              ) : null}

              {generating ? (
                <LoadingState label="Asking the AI planner to build your itinerary..." />
              ) : null}

              {saveNote ? (
                <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                  {saveNote}
                </p>
              ) : null}

              {displayItinerary && !generating ? (
                <>
                  {attractions.phase === 'error' ? (
                    <p className="text-xs text-rose-600">
                      Attraction names could not be verified for display; the itinerary itself is
                      unaffected.
                    </p>
                  ) : null}
                  <ItinerarySummary itinerary={displayItinerary} trip={selectedTrip} />
                  <div className="flex flex-col gap-5">
                    {displayItinerary.itinerary.map((day) => (
                      <ItineraryDay
                        key={day.day}
                        day={day}
                        attractionNames={attractionNames}
                      />
                    ))}
                  </div>
                  <ItineraryTips itinerary={displayItinerary} />
                </>
              ) : null}

              {!displayItinerary && !generating && !generateError ? (
                <EmptyState
                  title="This trip has no itinerary yet"
                  description="Optional preferences above tailor the plan, then press Generate. Your selections determine the arrangement — never the facts."
                />
              ) : null}
            </>
          ) : null}
        </div>
      ) : (
        <EmptyState
          title="Choose a saved trip to begin"
          description="The planner needs a trip with a destination, travelers, days and budget to work from."
        />
      )}
    </section>
  )
}