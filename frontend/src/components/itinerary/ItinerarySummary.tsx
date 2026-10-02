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
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Trip at a glance</h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Destination
          </dt>
          <dd className="font-medium text-slate-900">{summary.destination}</dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Travelers
          </dt>
          <dd className="font-medium text-slate-900">{summary.travelers}</dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Days</dt>
          <dd className="font-medium text-slate-900">{summary.days}</dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Starting from
          </dt>
          <dd className="font-medium text-slate-900">{trip.startingLocation}</dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Food plan</dt>
          <dd className="font-medium text-slate-900">
            {trip.foodPlan ? trip.foodPlan.charAt(0).toUpperCase() + trip.foodPlan.slice(1) : 'Standard'}
          </dd>
        </dl>
        {trip.preferences.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {trip.preferences.map((preference) => (
              <span
                key={preference}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
              >
                {preference}
              </span>
            ))}
          </div>
        ) : null}
        <p className="mt-4 text-xs text-slate-400">
          Destination, travelers and days are server-computed from verified trip data.
        </p>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <h3 className="text-base font-semibold text-emerald-900">Budget snapshot</h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Total budget
          </dt>
          <dd className="font-semibold text-emerald-900">{formatINR(trip.budget)}</dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Rooms needed
          </dt>
          <dd className="font-medium text-emerald-900">
            {trip.numberOfRooms != null ? trip.numberOfRooms : '—'}
          </dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Nights
          </dt>
          <dd className="font-medium text-emerald-900">
            {trip.numberOfNights != null ? trip.numberOfNights : '—'}
          </dd>
          <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Attractions selected
          </dt>
          <dd className="font-medium text-emerald-900">{trip.selectedAttractions.length}</dd>
        </dl>
        <p className="mt-4 text-xs text-emerald-700">
          The AI cannot change any price or fee — the budget above comes straight from the saved
          trip.
        </p>
      </div>
    </div>
  )
}