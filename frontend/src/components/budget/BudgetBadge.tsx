import { formatINR } from '../../utils/format'

interface BudgetBadgeProps {
  remaining: number
}

/** Status pill for a calculated budget result. */
export function BudgetBadge({ remaining }: BudgetBadgeProps) {
  const over = remaining < 0
  const exact = remaining === 0
  const tone = over
    ? 'bg-rose-100 text-rose-700'
    : exact
      ? 'bg-amber-100 text-amber-700'
      : 'bg-emerald-100 text-emerald-700'
  const label = over
    ? `Over budget by ${formatINR(Math.abs(remaining))}`
    : exact
      ? 'Budget fully allocated'
      : `Within budget · ${formatINR(remaining)} to spare`

  return (
    <span className={`inline-flex self-start rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>
      {label}
    </span>
  )
}