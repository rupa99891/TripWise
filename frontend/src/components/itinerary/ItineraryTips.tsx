import type { GeneratedItinerary } from '../../types/api'

interface ItineraryTipsProps {
  itinerary: GeneratedItinerary
}

/** AI planning tips and the explicit list of assumptions at the end of a plan. */
export function ItineraryTips({ itinerary }: ItineraryTipsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {itinerary.tips.length > 0 ? (
        <div className="card gap-1 border-sky-200 bg-sky-50/70 p-6">
          <h3 className="text-xs font-bold uppercase tracking-wide text-sky-700">
            Planning tips
          </h3>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm leading-relaxed text-sky-900">
            {itinerary.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span aria-hidden="true" className="mt-0.5 text-sky-500">
                  •
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {itinerary.assumptions.length > 0 ? (
        <div className="card gap-1 border-amber-200 bg-amber-50/70 p-6">
          <h3 className="text-xs font-bold uppercase tracking-wide text-amber-700">
            What was assumed
          </h3>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm leading-relaxed text-amber-900">
            {itinerary.assumptions.map((assumption) => (
              <li key={assumption} className="flex gap-2">
                <span aria-hidden="true" className="mt-0.5 text-amber-500">
                  •
                </span>
                {assumption}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-amber-700">
            Anything not certified by the trip's verified data is called out here instead of being
            invented.
          </p>
        </div>
      ) : null}
    </div>
  )
}