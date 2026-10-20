import type { TravelDistance } from '../../types/api'
import { formatDistanceKm } from '../../utils/format'

interface TravelDistanceCardProps {
  distance?: TravelDistance | null
  isLoading?: boolean
}

function formatDuration(totalMinutes: number | null): string {
  if (totalMinutes === null) return '—'
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} min`
  if (minutes === 0) return `${hours} hr${hours > 1 ? 's' : ''}`
  return `${hours} hr ${minutes} min`
}

/** Driving distance and time estimate for rail/road itineraries via OSRM. */
export function TravelDistanceCard({ distance, isLoading = false }: TravelDistanceCardProps) {
  return (
    <div className="card gap-2.5 p-5">
      <div className="flex items-center gap-2">
        <svg
          aria-hidden="true"
          className="h-4 w-4 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.75}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
          />
        </svg>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Travel route
        </h3>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2.5 py-1 text-sm text-slate-500">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-sky-600"
          />
          Estimating route...
        </div>
      ) : !distance ? (
        <p className="text-sm text-slate-500">Route estimate unavailable for this destination.</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-slate-50 p-3 text-center">
              <dd className="font-display text-2xl font-bold text-slate-900">
                {formatDistanceKm(distance.distanceKm)}
              </dd>
              <dt className="mt-0.5 text-xs text-slate-500">Distance</dt>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center">
              <dd className="font-display text-2xl font-bold text-slate-900">
                {formatDuration(distance.durationMinutes)}
              </dd>
              <dt className="mt-0.5 text-xs text-slate-500">Duration</dt>
            </div>
          </dl>
          <p className="text-xs text-slate-400">
            Best estimate via {distance.provider} ({distance.mode})
          </p>
        </>
      )}
    </div>
  )
}