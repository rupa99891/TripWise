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
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all ${
        isSelected ? 'border-sky-500 ring-2 ring-sky-500/25' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-800 to-teal-800 p-5 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full bg-sky-400/25 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-3">
          <span
            className={`badge ${
              plan.rank === 1 ? 'bg-emerald-400 text-emerald-950' : 'bg-white/15 text-white'
            }`}
          >
            {plan.rank === 1 ? '★ Best fit' : `#${plan.rank}`}
          </span>
          <span className="badge bg-white/15 text-white">Score {plan.score.toFixed(1)}/100</span>
        </div>
        <div className="relative mt-4 flex items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold leading-tight">{plan.hotel.name}</h3>
            <p className="mt-1 text-xs font-medium text-sky-200">
              {plan.hotel.rating.toFixed(1)} ★ hotel rating
            </p>
          </div>
          <p className="text-right">
            <span className="font-display text-xl font-bold">{formatINR(plan.perPerson)}</span>
            <span className="block text-[11px] font-medium text-sky-200">per person</span>
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-0.5 rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Stay</span>
            <span className="text-sm font-semibold text-slate-900">
              {plan.rooms} rm × {plan.nights} nt
            </span>
            <span className="text-[11px] text-slate-500">{formatINR(plan.hotel.pricePerNight)}/night</span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Food</span>
            <span className="truncate text-sm font-semibold text-slate-900">{plan.foodPlan.name}</span>
            <span className="text-[11px] text-slate-500">
              {formatINR(plan.foodPlan.perPersonPerDay)}/day
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Attractions</span>
            <span className="text-sm font-semibold text-slate-900">{plan.attractions.length} picked</span>
            <span className="text-[11px] text-slate-500">
              {formatINR(plan.breakdown.attractions)} entry
            </span>
          </div>
        </div>

        {plan.attractions.length > 0 ? (
          <ul className="flex flex-wrap gap-1">
            {plan.attractions.slice(0, 4).map((attraction) => (
              <li key={attraction._id} className="chip">
                {attraction.name}
              </li>
            ))}
            {plan.attractions.length > 4 ? (
              <li className="chip">+{plan.attractions.length - 4} more</li>
            ) : null}
          </ul>
        ) : null}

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

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">
            {plan.remainingBudget >= 0 ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                {formatINR(plan.remainingBudget)} left in budget
              </span>
            ) : (
              <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                Over budget
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => onSelect(plan)}
            className={isSelected ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          >
            {isSelected ? 'Selected plan' : 'Choose this plan'}
          </button>
        </div>

        <blockquote className="rounded-xl border-l-4 border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
          {plan.explanation}
        </blockquote>
      </div>
    </article>
  )
}