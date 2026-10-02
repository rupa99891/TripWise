import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { useOnce } from '../hooks/useOnce'
import { fetchDestinations } from '../services/api/destinations'
import { fetchTrips } from '../services/api/trips'
import type { Trip } from '../types/api'
import { formatINR } from '../utils/format'

interface TripsWithDestinations {
  trips: Trip[]
  destinations: Record<string, string>
}

interface TripCardProps {
  trip: Trip
  destinations: Record<string, string>
}

function TripCard({ trip, destinations }: TripCardProps) {
  const hotel = trip.selectedHotel ? 'Plan saved with a selected stay' : 'No stay selected'
  const destinationName = destinations[trip.destination] ?? 'Destination'
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">
          {trip.days} day(s) in {destinationName}
        </h3>
        {trip.generatedItinerary ? (
          <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-700">
            Itinerary ready
          </span>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Starting from</dt>
          <dd className="font-medium text-slate-900">{trip.startingLocation}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Travelers</dt>
          <dd className="font-medium text-slate-900">{trip.travelers}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Budget</dt>
          <dd className="font-medium text-slate-900">{formatINR(trip.budget)}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Stay</dt>
          <dd className="font-medium text-slate-900">{hotel}</dd>
        </div>
        {trip.foodPlan ? (
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Food plan</dt>
            <dd className="font-medium capitalize text-slate-900">{trip.foodPlan}</dd>
          </div>
        ) : null}
        {trip.selectedAttractions.length > 0 ? (
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Attractions</dt>
            <dd className="font-medium text-slate-900">{trip.selectedAttractions.length} selected</dd>
          </div>
        ) : null}
      </dl>

      <p className="text-xs text-slate-400">
        Saved {new Date(trip.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
        {trip.generatedItinerary ? ' · last itinerary generated recently' : ''}
      </p>

      <Link
        to={`/itinerary?trip=${trip._id}`}
        className="mt-auto w-fit rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
      >
        {trip.generatedItinerary ? 'View itinerary' : 'Open in itinerary planner'}
      </Link>
    </article>
  )
}

/** Saved trips list with loading / error / empty states. */
export function MyTripsPage() {
  const loadTrips = useCallback(
    async (): Promise<TripsWithDestinations> => {
      const [paginated, destinationEntries] = await Promise.all([
        fetchTrips({ limit: 50 }),
        fetchDestinations({ limit: 200 }).then((page) => page.data),
      ])
      const destinations: Record<string, string> = {}
      for (const destination of destinationEntries) {
        destinations[destination._id] = destination.name
      }
      return { trips: paginated.data, destinations }
    },
    [],
  )
  const loading = useOnce(loadTrips)
  const trips = loading.data?.trips ?? null
  const destinations = loading.data?.destinations ?? {}

  return (
    <section className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My trips</h1>
        <p className="mt-1 text-slate-600">
          Trips you save from the Smart trip optimizer, ready to open in the itinerary planner.
        </p>
      </div>

      {loading.phase === 'loading' ? <LoadingState label="Loading your trips..." /> : null}

      {loading.phase === 'error' ? (
        <ErrorState message="Unable to load your trips." onRetry={loading.reload} />
      ) : null}

      {loading.phase === 'ready' && (trips ?? []).length === 0 ? (
        <EmptyState
          title="No saved trips yet"
          description="Build a plan in the Smart trip optimizer and save it — trips you save will be listed here."
          action={
            <Link
              to="/plan"
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
            >
              Plan your first trip
            </Link>
          }
        />
      ) : null}

      {loading.phase === 'ready' && (trips ?? []).length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {trips?.map((trip) => <TripCard key={trip._id} trip={trip} destinations={destinations} />)}
        </div>
      ) : null}
    </section>
  )
}