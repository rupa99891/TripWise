import type { Hotel } from '../../types/api'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface HotelCardProps {
  hotel: Hotel
}

/** Hotel card shown in the "Where to Stay" section. */
export function HotelCard({ hotel }: HotelCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <ImageWithFallback src={hotel.image} alt={hotel.name} className="h-40 w-full object-cover" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-base font-semibold text-slate-900">{hotel.name}</h3>
        <p className="line-clamp-2 text-sm text-slate-600">{hotel.description}</p>
        <p className="text-sm text-slate-500">{hotel.roomsAvailable} rooms available</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <p className="text-sm font-semibold text-slate-900">
            ₹{hotel.pricePerNight}
            <span className="text-xs font-normal text-slate-500"> / night</span>
          </p>
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            ★ {hotel.rating.toFixed(1)}
          </span>
        </div>
        {hotel.amenities.length > 0 ? (
          <div className="flex flex-wrap gap-1 pt-1">
            {hotel.amenities.slice(0, 6).map((amenity) => (
              <span key={amenity} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {amenity}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  )
}