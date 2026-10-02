import type { TravelDistance } from '../../types/api'

interface TravelDistanceCardProps {
  distance: TravelDistance
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} hr`
  return `${hours} hr ${rest} min`
}

/** Compact travel-distance card shown beside a selected trip. */
export function TravelDistanceCard({ distance }: TravelDistanceCardProps) {
  const duration = distance.durationMinutes != null ? formatDuration(distance.durationMinutes) : null

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Distance from {distance.origin.name}
      </p>
      <p className="mt-1 text-2xl font-bold text-slate-900">
        ~{distance.distanceKm.toLocaleString(undefined, { maximumFractionDigits: 1 })} km
      </p>
      {duration ? (
        <p className="text-sm text-slate-600">Estimated {duration} by {distance.mode}</p>
      ) : (
        <p className="text-sm text-slate-600">Straight-line distance</p>
      )}
      <p className="mt-3 text-xs text-slate-400">
        via {distance.provider}
        {distance.cached ? ' · cached' : ''}
      </p>
    </div>
  )
}