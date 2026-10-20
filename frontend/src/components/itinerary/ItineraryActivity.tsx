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
    <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-inset ring-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge badge-slate">{label}</span>
        {attractionName ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m4.5 12.75 6 6 9-13.5"
              />
            </svg>
            Verified: {attractionName}
          </span>
        ) : null}
      </div>
      {session.activity ? (
        <p className="text-sm font-semibold text-slate-900">{session.activity}</p>
      ) : null}
      {session.description ? (
        <p className="text-sm leading-relaxed text-slate-600">{session.description}</p>
      ) : null}
    </div>
  )
}