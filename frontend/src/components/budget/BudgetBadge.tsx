import { formatINR } from '../../utils/format'

interface BudgetBadgeProps {
  remaining: number
}

/** Status pill for a calculated budget result. */
export function BudgetBadge({ remaining }: BudgetBadgeProps) {
  const over = remaining < 0
  const exact = remaining === 0
  const tone = over ? 'badge-rose' : exact ? 'badge-amber' : 'badge-emerald'
  const label = over
    ? `Over budget by ${formatINR(Math.abs(remaining))}`
    : exact
      ? 'Budget fully allocated'
      : `Within budget · ${formatINR(remaining)} to spare`

  return (
    <span className={`badge self-start ${tone}`}>
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${over ? 'bg-rose-500' : exact ? 'bg-amber-500' : 'bg-emerald-500'}`}
      />
      {label}
    </span>
  )
}