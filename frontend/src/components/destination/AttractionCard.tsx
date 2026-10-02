import type { Attraction } from '../../types/api'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface AttractionCardProps {
  attraction: Attraction
}

/** Attraction card shown in the "Things to Do" section. */
export function AttractionCard({ attraction }: AttractionCardProps) {
  const hours =
    attraction.openingTime && attraction.closingTime
      ? `${attraction.openingTime} — ${attraction.closingTime}`
      : null

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <ImageWithFallback
        src={attraction.image}
        alt={attraction.name}
        className="h-40 w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">{attraction.name}</h3>
          {attraction.category ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
              {attraction.category}
            </span>
          ) : null}
        </div>
        <p className="line-clamp-2 text-sm text-slate-600">{attraction.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <p className="text-sm font-semibold text-slate-900">
            {attraction.entryFee === 0 ? 'Free entry' : `₹${attraction.entryFee}`}
          </p>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
            ★ {attraction.rating.toFixed(1)}
          </span>
        </div>
        {hours ? <p className="text-xs text-slate-500">Open {hours}</p> : null}
      </div>
    </article>
  )
}