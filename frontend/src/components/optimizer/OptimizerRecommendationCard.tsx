import type { OptimizerPlan } from '../../types/api'
import { formatINR } from '../../utils/format'

interface OptimizerRecommendationCardProps {
  plan: OptimizerPlan
  onSelect: (plan: OptimizerPlan) => void
  isSelected: boolean
}

const BREAKDOWN_ROWS: Array<{ key: keyof OptimizerPlan['breakdown']; label: string }> = [
  { key: 'accommodation', label: 'Accommodation' },
  { key: 'food', label: 'Food' },
  { key: 'attractions', label: 'Attractions' },
  { key: 'transport', label: 'Transport' },
  { key: 'miscellaneous', label: 'Miscellaneous (10%)' },
]

/** One rule-based optimizer recommendation with a full cost breakdown. */
export function OptimizerRecommendationCard({
  plan,
  onSelect,
  isSelected,
}: OptimizerRecommendationCardProps) {
  return (
    <article
      className={`flex flex-col gap-4 overflow-hidden rounded-xl border bg-white shadow-sm transition-colors ${
        isSelected ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-slate-200'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
          isSelected ? 'bg-sky-50' : 'bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
              plan.rank === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {plan.rank === 1 ? 'Best fit' : `#${plan.rank}`}
          </span>
          <span className="text-sm font-semibold text-slate-900">{plan.hotel.name}</span>
          <span className="text-sm text-amber-600">{plan.hotel.rating.toFixed(1)} ★</span>
        </div>
        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
          Score {plan.score.toFixed(1)}/100
        </span>
      </div>

      <div className="flex flex-col gap-4 px-5 pb-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1 rounded-lg bg-slate-50 p-3">
            <span className="text-xs uppercase tracking-wide text-slate-500">Stay</span>
            <span className="text-sm font-semibold text-slate-900">
              {plan.rooms} room(s) × {plan.nights} night(s)
            </span>
            <span className="text-xs text-slate-500">
              {formatINR(plan.hotel.pricePerNight)} / night
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-lg bg-slate-50 p-3">
            <span className="text-xs uppercase tracking-wide text-slate-500">Food</span>
            <span className="text-sm font-semibold text-slate-900">{plan.foodPlan.name}</span>
            <span className="text-xs text-slate-500">
              {formatINR(plan.foodPlan.perPersonPerDay)} / person / day
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-lg bg-slate-50 p-3">
            <span className="text-xs uppercase tracking-wide text-slate-500">Attractions</span>
            {plan.attractions.length > 0 ? (
              <ul className="flex flex-wrap gap-1">
                {plan.attractions.map((attraction) => (
                  <li
                    key={attraction._id}
                    className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700"
                  >
                    {attraction.name}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-slate-500">None</span>
            )}
          </div>
        </div>

        <dl className="divide-y divide-slate-100 border-y border-slate-100">
          {BREAKDOWN_ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between py-2 text-sm">
              <dt className="text-slate-600">{row.label}</dt>
              <dd className="font-medium text-slate-900">{formatINR(plan.breakdown[row.key])}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between py-2 text-sm font-bold">
            <dt className="text-slate-900">Total</dt>
            <dd className="text-slate-900">{formatINR(plan.breakdown.total)}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-slate-900">{formatINR(plan.perPerson)}</span>
            <span className="text-slate-500"> per person</span>
            {plan.remainingBudget >= 0 ? (
              <>
                <span className="text-slate-400"> · </span>
                <span className="font-medium text-emerald-600">
                  {formatINR(plan.remainingBudget)} left in budget
                </span>
              </>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onSelect(plan)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              isSelected
                ? 'bg-sky-600 text-white hover:bg-sky-700'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isSelected ? 'Selected plan' : 'Choose this plan'}
          </button>
        </div>

        <blockquote className="rounded-lg border-l-4 border-sky-200 bg-sky-50 px-4 py-3 text-sm text-slate-700">
          {plan.explanation}
        </blockquote>
      </div>
    </article>
  )
}