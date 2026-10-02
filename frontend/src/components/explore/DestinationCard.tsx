import { Link } from 'react-router-dom'
import type { Destination } from '../../types/api'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface DestinationCardProps {
  destination: Destination
}

/** Destination card linking to the destination detail page. */
export function DestinationCard({ destination }: DestinationCardProps) {
  return (
    <Link
      to={`/destination/${destination._id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <ImageWithFallback
        src={destination.image}
        alt={destination.name}
        className="h-44 w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700">
            {destination.name}
          </h3>
          <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-700">
            {destination.category}
          </span>
        </div>
        <p className="text-sm text-slate-500">
          {destination.city}, {destination.country}
        </p>
        <p className="line-clamp-2 text-sm text-slate-600">{destination.description}</p>
        <span className="mt-auto inline-flex items-center pt-2 text-sm font-semibold text-sky-600 group-hover:text-sky-700">
          View Details
          <svg
            aria-hidden="true"
            className="ml-1 h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12l-7.5 7.5M21 12H3" />
          </svg>
        </span>
      </div>
    </Link>
  )
}