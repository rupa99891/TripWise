import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { useOnce } from '../hooks/useOnce'
import { fetchDestinations } from '../services/api/destinations'
import { fetchHotels } from '../services/api/hotels'
import { fetchTrips } from '../services/api/trips'
import type { Trip } from '../types/api'
import { formatINR } from '../utils/format'

interface TripsWithDestinations {
  trips: Trip[]
  destinations: Record<string, string>
  hotelNames: Record<string, string>
}

interface TripCardProps {
  trip: Trip
  destinations: Record<string, string>
  hotelNames: Record<string, string>
}

function TripCard({ trip, destinations, hotelNames }: TripCardProps) {
  const hotelName = trip.selectedHotel ? hotelNames[trip.selectedHotel] : null
  const hotel = hotelName
    ? hotelName
    : trip.selectedHotel
      ? 'Selected stay'
      : 'No stay selected'
  const destinationName = destinations[trip.destination] ?? 'Destination'
  const hasItinerary = Boolean(trip.generatedItinerary)
  return (
    <article className="card card-interactive gap-4 p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-bold leading-tight text-slate-900">
          {trip.days} day(s) in {destinationName}
        </h3>
        {hasItinerary ? (
          <span className="badge badge-sky shrink-0">AI itinerary ready</span>
        ) : (
          <span className="badge badge-slate shrink-0">No AI itinerary yet</span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Starting from
          </dt>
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
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Attractions
            </dt>
            <dd className="font-medium text-slate-900">{trip.selectedAttractions.length} selected</dd>
          </div>
        ) : null}
      </dl>

      <p className="text-xs text-slate-400">
        Saved{' '}
        {new Date(trip.createdAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })}
        {hasItinerary ? ' · last itinerary generated recently' : ''}
      </p>

      <Link to={`/itinerary?trip=${trip._id}`} className="btn btn-primary btn-sm mt-auto self-start">
        {hasItinerary ? 'View itinerary' : 'Open in itinerary planner'}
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
      const hotelNames: Record<string, string> = {}
      for (const destinationId of new Set(paginated.data.map((trip) => trip.destination))) {
        const page = await fetchHotels({ destination: destinationId, limit: 100 })
        for (const hotel of page.data) {
          hotelNames[hotel._id] = hotel.name
        }
      }
      return { trips: paginated.data, destinations, hotelNames }
    },
    [],
  )
  const loading = useOnce(loadTrips)
  const trips = loading.data?.trips ?? null
  const destinations = loading.data?.destinations ?? {}
  const hotelNames = loading.data?.hotelNames ?? {}

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <span className="eyebrow text-sky-600">Saved plans</span>
        <h1 className="page-title">My trips</h1>
        <p className="page-subtitle">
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
            <Link to="/plan" className="btn btn-primary btn-sm mt-1">
              Plan your first trip
            </Link>
          }
        />
      ) : null}

      {loading.phase === 'ready' && (trips ?? []).length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {trips?.map((trip) => (
            <TripCard key={trip._id} trip={trip} destinations={destinations} hotelNames={hotelNames} />
          ))}
        </div>
      ) : null}
    </section>
  )
}
