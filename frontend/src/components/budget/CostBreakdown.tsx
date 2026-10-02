import type { BudgetResult, Hotel } from '../../types/api'
import { formatINR } from '../../utils/format'

interface BreakdownRowProps {
  label: string
  value: string
  strong?: boolean
}

function BreakdownRow({ label, value, strong = false }: BreakdownRowProps) {
  return (
    <div className={`flex items-center justify-between gap-2 ${strong ? 'text-sm font-semibold' : 'text-sm'}`}>
      <dt className={strong ? 'text-slate-900' : 'text-slate-500'}>{label}</dt>
      <dd className="text-slate-900">{value}</dd>
    </div>
  )
}

interface CostBreakdownProps {
  result: BudgetResult
  selectedHotel: string
  hotelOptions: Hotel[]
}

/** Itemised cost summary with the room formula spelled out. */
export function CostBreakdown({ result, selectedHotel, hotelOptions }: CostBreakdownProps) {
  const { breakdown } = result
  const hotel = hotelOptions.find((option) => option._id === result.hotelId)

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg bg-slate-50 px-3 py-2.5">
        {hotel ? (
          <>
            <p className="text-sm font-medium text-slate-900">{hotel.name}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {result.rooms} room(s) × {formatINR(hotel.pricePerNight)} × {result.nights} night(s) ={' '}
              {formatINR(breakdown.accommodation)}
            </p>
          </>
        ) : (
          <p className="text-sm font-medium text-slate-500">{selectedHotel}</p>
        )}
      </div>

      <dl className="flex flex-col gap-1.5">
        <BreakdownRow
          label="Food"
          value={`${formatINR(breakdown.food)} · ${formatINR(result.dailyFoodCostPerPerson)}/person/day`}
        />
        <BreakdownRow label="Attractions" value={formatINR(breakdown.attractions)} />
        <BreakdownRow label="Transport" value={formatINR(breakdown.transport)} />
        <BreakdownRow label="Miscellaneous" value={formatINR(breakdown.miscellaneous)} />
        <div className="border-t border-slate-200 pt-1.5" />
        <BreakdownRow label="Subtotal" value={formatINR(result.subtotal)} />
        <BreakdownRow label="Total" value={formatINR(result.total)} strong />
        <BreakdownRow label="Per person" value={formatINR(result.perPerson)} />
      </dl>
    </div>
  )
}