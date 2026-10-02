import type { ItinerarySession } from '../../types/api'

interface ItineraryActivityProps {
  label: 'Morning' | 'Afternoon' | 'Evening'
  session: ItinerarySession
  /** Maps verified attraction ids to their names for cross-referencing. */
  attractionNames?: Record<string, string>
}

/** One planned block (morning/afternoon/evening) within an itinerary day. */
export function ItineraryActivity({ label, session, attractionNames }: ItineraryActivityProps) {
  const attractionName = session.attractionId ? attractionNames?.[session.attractionId] : undefined

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </span>
        {attractionName ? (
          <span className="text-xs font-medium text-emerald-700">Verified: {attractionName}</span>
        ) : null}
      </div>
      {session.activity ? (
        <p className="text-sm font-semibold text-slate-900">{session.activity}</p>
      ) : null}
      {session.description ? <p className="text-sm text-slate-600">{session.description}</p> : null}
    </div>
  )
}