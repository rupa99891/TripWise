import type { Attraction } from '../../types/api'
import { formatINR } from '../../utils/format'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface AttractionCardProps {
  attraction: Attraction
}

/** Attraction card shown in the "Things to Do" section. */
export function AttractionCard({ attraction }: AttractionCardProps) {
  return (
    <article className="card card-interactive gap-3 overflow-hidden">
      <div className="relative h-44 overflow-hidden">
        <ImageWithFallback
          src={attraction.image}
          alt={attraction.name}
          className="h-full w-full object-cover"
        />
        <span className="badge badge-slate absolute right-2.5 top-2.5 bg-white/90 backdrop-blur">
          {attraction.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-5 pb-5">
        <h3 className="font-display text-lg font-bold text-slate-900">{attraction.name}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {attraction.description}
        </p>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-700">Entry {formatINR(attraction.entryFee)}</p>
          <p className="text-xs text-slate-500">
            {attraction.openingTime === '00:00' ? 'Open all day' : `Open ${attraction.openingTime}–${attraction.closingTime}`}
          </p>
        </div>
      </div>
    </article>
  )
}