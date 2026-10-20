import type { Hotel } from '../../types/api'
import { formatINR } from '../../utils/format'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface HotelCardProps {
  hotel: Hotel
}

/** Hotel card shown in the "Where to Stay" section. */
export function HotelCard({ hotel }: HotelCardProps) {
  return (
    <article className="card card-interactive gap-3 overflow-hidden">
      <div className="relative h-44 overflow-hidden">
        <ImageWithFallback src={hotel.image} alt={hotel.name} className="h-full w-full object-cover" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent"
        />
        <span className="badge badge-amber absolute right-2.5 top-2.5 bg-white/90 backdrop-blur">
          ★ {hotel.rating.toFixed(1)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-5 pb-5">
        <h3 className="font-display text-lg font-bold text-slate-900">{hotel.name}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{hotel.description}</p>
        <p className="text-xs font-medium text-slate-500">
          {hotel.roomsAvailable} rooms available
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-lg font-bold text-slate-900">
            {formatINR(hotel.pricePerNight)}
            <span className="ml-1 text-xs font-normal text-slate-500">/ night</span>
          </p>
        </div>
        {hotel.amenities.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {hotel.amenities.slice(0, 6).map((amenity) => (
              <span key={amenity} className="chip">
                {amenity}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  )
}