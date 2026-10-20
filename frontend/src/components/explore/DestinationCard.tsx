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
      className="group card card-interactive overflow-hidden"
    >
      <div className="relative h-48 overflow-hidden">
        <ImageWithFallback
          src={destination.image}
          alt={destination.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent"
        />
        <span className="badge badge-sky absolute left-3 top-3 bg-white/90 backdrop-blur">
          {destination.category}
        </span>
        <div className="absolute bottom-3 left-4 right-4">
          <h3 className="font-display text-lg font-bold leading-tight text-white drop-shadow-sm">
            {destination.name}
          </h3>
          <p className="text-xs font-medium text-slate-200">
            {destination.city}, {destination.country}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {destination.description}
        </p>
        <span className="link-arrow mt-auto pt-1.5">
          View details
          <svg
            aria-hidden="true"
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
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