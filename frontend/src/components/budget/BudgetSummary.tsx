import type { BudgetResult } from '../../types/api'
import { formatINR } from '../../utils/format'
import { BudgetBadge } from './BudgetBadge'
import { Spinner } from '../ui/Spinner'

interface BudgetSummaryProps {
  budget: number
  estimate: BudgetResult | null
  loading: boolean
  error: string | null
  onRefresh: () => void
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2 ${strong ? 'text-sm font-semibold' : 'text-sm'}`}>
      <dt className={strong ? 'text-slate-900' : 'text-slate-500'}>{label}</dt>
      <dd className="text-slate-900">{value}</dd>
    </div>
  )
}

/** Budget awareness block: total budget, estimated cost, remaining, status. */
export function BudgetSummary({ budget, estimate, loading, error, onRefresh }: BudgetSummaryProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Budget check</h3>
        {loading && estimate ? <span className="text-xs text-slate-400">Recalculating...</span> : null}
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
          <p className="text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="mt-1 text-xs font-semibold text-rose-700 underline"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading && !estimate ? <Spinner label="Calculating estimate..." /> : null}

      {estimate ? (
        <dl className="flex flex-col gap-1.5">
          <SummaryRow label="Total budget" value={formatINR(budget)} />
          <SummaryRow label="Estimated cost" value={formatINR(estimate.total)} />
          <SummaryRow label="Remaining" value={formatINR(estimate.remaining)} strong />
          <BudgetBadge remaining={estimate.remaining} />
        </dl>
      ) : null}
    </div>
  )
}