import type { Hotel } from '../../types/api'
import { formatINR } from '../../utils/format'
import { estimateHotelCost, requiredRooms, tripNights } from '../../utils/tripMath'

interface HotelComparisonProps {
  /** The (up to 3) hotels currently in the comparison. */
  hotels: Hotel[]
  travelers: number
  days: number
  selectedHotelId: string | null
  onSelect: (id: string) => void
  onRemove: (id: string) => void
}

/** Side-by-side table comparing a small set of hotels. */
export function HotelComparison({
  hotels,
  travelers,
  days,
  selectedHotelId,
  onSelect,
  onRemove,
}: HotelComparisonProps) {
  const rooms = requiredRooms(travelers)
  const nights = tripNights(days)

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Hotel</th>
            <th className="px-4 py-3 font-semibold">Price / night</th>
            <th className="px-4 py-3 font-semibold">Rooms</th>
            <th className="px-4 py-3 font-semibold">Nights</th>
            <th className="px-4 py-3 font-semibold">Estimated cost</th>
            <th className="px-4 py-3 font-semibold">Rating</th>
            <th className="px-4 py-3 font-semibold">Available</th>
            <th className="px-4 py-3 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {hotels.map((hotel) => {
            const selected = hotel._id === selectedHotelId
            const cost = estimateHotelCost(hotel.pricePerNight, travelers, days)
            return (
              <tr key={hotel._id} className={selected ? 'bg-sky-50' : ''}>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {hotel.name}
                  {selected ? (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                      Selected
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-slate-700">{formatINR(hotel.pricePerNight)}</td>
                <td className="px-4 py-3 text-slate-700">{rooms}</td>
                <td className="px-4 py-3 text-slate-700">{nights}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {nights > 0 ? formatINR(cost) : '—'}
                </td>
                <td className="px-4 py-3 text-slate-700">★ {hotel.rating.toFixed(1)}</td>
                <td className="px-4 py-3 text-slate-700">{hotel.roomsAvailable}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onSelect(hotel._id)}
                      disabled={hotel.roomsAvailable < rooms}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-sky-600 text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400'
                      }`}
                    >
                      {selected ? 'Selected' : 'Select'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(hotel._id)}
                      className="text-xs font-semibold text-slate-400 underline hover:text-slate-600"
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}