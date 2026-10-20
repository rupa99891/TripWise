import type { GeneratedItinerary, Trip } from '../../types/api'
import { formatINR } from '../../utils/format'

interface ItinerarySummaryProps {
  itinerary: GeneratedItinerary
  trip: Trip
}

/** Verified trip + budget facts alongside a generated itinerary. */
export function ItinerarySummary({ itinerary, trip }: ItinerarySummaryProps) {
  const summary = itinerary.tripSummary

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="card gap-1 p-6">
        <h3 className="font-display text-base font-bold text-slate-900">Trip at a glance</h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Destination
            </dt>
            <dd className="font-medium text-slate-900">{summary.destination}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Travelers
            </dt>
            <dd className="font-medium text-slate-900">{summary.travelers}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Days</dt>
            <dd className="font-medium text-slate-900">{summary.days}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Starting from
            </dt>
            <dd className="font-medium text-slate-900">{trip.startingLocation}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Food plan
            </dt>
            <dd className="font-medium text-slate-900">
              {trip.foodPlan
                ? trip.foodPlan.charAt(0).toUpperCase() + trip.foodPlan.slice(1)
                : 'Standard'}
            </dd>
          </div>
        </dl>
        {trip.preferences.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {trip.preferences.map((preference) => (
              <span key={preference} className="chip">
                {preference}
              </span>
            ))}
          </div>
        ) : null}
        <p className="mt-4 text-xs text-slate-400">
          Destination, travelers and days are server-computed from verified trip data.
        </p>
      </div>

      <div className="card gap-1 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6">
        <h3 className="font-display text-base font-bold text-emerald-900">Budget snapshot</h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              Total budget
            </dt>
            <dd className="font-semibold text-emerald-900">{formatINR(trip.budget)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              Rooms needed
            </dt>
            <dd className="font-medium text-emerald-900">
              {trip.numberOfRooms != null ? trip.numberOfRooms : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              Nights
            </dt>
            <dd className="font-medium text-emerald-900">
              {trip.numberOfNights != null ? trip.numberOfNights : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              Attractions selected
            </dt>
            <dd className="font-medium text-emerald-900">{trip.selectedAttractions.length}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-emerald-700">
          The AI cannot change any price or fee — the budget above comes straight from the saved
          trip.
        </p>
      </div>
    </div>
  )
}