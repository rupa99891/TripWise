import type { BudgetCalculateInput, BudgetResult } from '../../types/api'
import { formatINR } from '../../utils/format'
import { requiredRooms, tripNights } from '../../utils/tripMath'
import { BudgetSummary } from './BudgetSummary'

interface SummaryRow {
  label: string
  value: string
  sub?: string
}

interface TripSelectionSummaryProps {
  destinationName: string | null
  input: BudgetCalculateInput
  estimate: BudgetResult | null
  loading: boolean
  error: string | null
  onRefresh: () => void
  selectedHotelName: string | null
  foodPlanName: string
  foodPlanRate: number | null
  finalized?: boolean
  estimateLabel?: string
}

function SummaryRow({ label, value, sub }: SummaryRow) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right">
        <span className="font-medium text-slate-900">{value}</span>
        {sub ? <span className="block text-xs text-slate-400">{sub}</span> : null}
      </dd>
    </div>
  )
}

/**
 * Live breakdown of the current trip selections. Cost figures only appear
 * once the backend calculation returns, so the backend stays the source of
 * truth; structure (rooms, nights) mirrors the Phase 3 rules for display.
 */
export function TripSelectionSummary({
  destinationName,
  input,
  estimate,
  loading,
  error,
  onRefresh,
  selectedHotelName,
  foodPlanName,
  foodPlanRate,
  finalized = false,
  estimateLabel,
}: TripSelectionSummaryProps) {
  const rooms = requiredRooms(input.travelers)
  const nights = tripNights(input.days)

  const rows: SummaryRow[] = [
    { label: 'Destination', value: destinationName ?? '—' },
    { label: 'Travelers', value: String(input.travelers) },
    { label: 'Days', value: String(input.days) },
    {
      label: 'Stay',
      value: selectedHotelName ?? 'No hotel selected',
      sub: `${rooms} room(s) · ${nights} night(s)`,
    },
    {
      label: 'Accommodation',
      value: estimate ? formatINR(estimate.breakdown.accommodation) : '—',
      sub: 'rooms × price × nights',
    },
    {
      label: 'Food plan',
      value: foodPlanName,
      sub: foodPlanRate != null ? `${formatINR(foodPlanRate)} / person / day` : undefined,
    },
    { label: 'Food estimate', value: estimate ? formatINR(estimate.breakdown.food) : '—' },
    { label: 'Attractions', value: `${(input.attractionIds ?? []).length} selected` },
    {
      label: 'Attraction estimate',
      value: estimate ? formatINR(estimate.breakdown.attractions) : '—',
    },
    {
      label: 'Transport',
      value: estimate
        ? formatINR(estimate.breakdown.transport)
        : input.transportBudget == null
          ? 'Default'
          : formatINR(input.transportBudget),
      sub: input.transportBudget == null ? 'backend default' : undefined,
    },
    {
      label: 'Miscellaneous',
      value: estimate ? formatINR(estimate.breakdown.miscellaneous) : '—',
      sub:
        input.miscellaneousPercentage == null
          ? '10% of subtotal (default)'
          : `${input.miscellaneousPercentage}% of subtotal`,
    },
  ]

  return (
    <div className="card gap-4 p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-slate-900">
          Trip selection summary
        </h3>
        {finalized ? (
          <span className="badge badge-emerald">✓ Final estimate</span>
        ) : (
          <span className="badge badge-amber">{estimateLabel ?? 'Estimate'}</span>
        )}
      </div>

      <dl className="flex flex-col gap-2">
        {rows.map((row) => (
          <SummaryRow key={row.label} {...row} />
        ))}
      </dl>

      <div className="border-t border-slate-100 pt-1">
        <dl className="flex flex-col gap-1.5">
          <SummaryRow
            label="Estimated total"
            value={estimate ? formatINR(estimate.total) : '—'}
            sub={estimate ? `${formatINR(estimate.perPerson)} per person` : undefined}
          />
        </dl>
      </div>

      <div className="border-t border-slate-100 pt-3">
        <BudgetSummary
          budget={input.budget}
          estimate={estimate}
          loading={loading}
          error={error}
          onRefresh={onRefresh}
        />
      </div>
    </div>
  )
}