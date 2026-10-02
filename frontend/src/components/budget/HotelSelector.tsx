import type { Hotel } from '../../types/api'
import { formatINR } from '../../utils/format'
import { estimateHotelCost } from '../../utils/tripMath'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface HotelSelectorProps {
  hotels: Hotel[]
  selectedHotelId: string | null
  travelers: number
  days: number
  compareIds: string[]
  maxCompare: number
  onToggleCompare: (id: string) => void
  onSelect: (id: string) => void
}

/**
 * Hotel cards with per-trip cost estimates and single-select. Cards for
 * hotels without enough rooms are disabled. A free "Compare" choice feeds
 * the comparison table.
 */
export function HotelSelector({
  hotels,
  selectedHotelId,
  travelers,
  days,
  compareIds,
  maxCompare,
  onToggleCompare,
  onSelect,
}: HotelSelectorProps) {
  const neededRooms = Math.ceil(travelers / 2)
  const nights = Math.max(days - 1, 0)

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {hotels.map((hotel) => {
        const selected = hotel._id === selectedHotelId
        const comparing = compareIds.includes(hotel._id)
        const enoughRooms = hotel.roomsAvailable >= neededRooms
        const compareDisabled = compareIds.length >= maxCompare && !comparing
        const cost = estimateHotelCost(hotel.pricePerNight, travelers, days)

        return (
          <article
            key={hotel._id}
            className={`flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-colors ${
              selected ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-slate-200'
            }`}
          >
            <ImageWithFallback
              src={hotel.image}
              alt={hotel.name}
              className="h-36 w-full object-cover"
            />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">{hotel.name}</h3>
                <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  ★ {hotel.rating.toFixed(1)}
                </span>
              </div>
              <p className="line-clamp-2 text-sm text-slate-600">{hotel.description}</p>
              <p className="text-xs text-slate-500">
                {hotel.roomsAvailable} rooms available · {neededRooms} room(s) needed
              </p>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-sm font-semibold text-slate-900">
                  {formatINR(hotel.pricePerNight)}
                  <span className="text-xs font-normal text-slate-500"> / night</span>
                </p>
                <p className="text-xs text-slate-500">
                  {nights > 0
                    ? `${neededRooms} room(s) · ${nights} night(s) ≈ ${formatINR(cost)}`
                    : 'Day trip — no overnight stay'}
                </p>
              </div>
              {hotel.amenities.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {hotel.amenities.slice(0, 4).map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={comparing}
                    disabled={compareDisabled}
                    onChange={() => onToggleCompare(hotel._id)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  Compare
                </label>
                <button
                  type="button"
                  onClick={() => onSelect(hotel._id)}
                  disabled={!enoughRooms}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-emerald-100 text-emerald-800'
                      : enoughRooms
                        ? 'bg-sky-600 text-white hover:bg-sky-700'
                        : 'cursor-not-allowed bg-slate-100 text-slate-400'
                  }`}
                >
                  {selected ? 'Selected' : 'Select'}
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}