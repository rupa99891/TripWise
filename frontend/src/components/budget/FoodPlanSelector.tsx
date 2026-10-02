import type { FoodPlan, FoodPlanLevel } from '../../types/api'
import { formatINR } from '../../utils/format'

interface FoodPlanSelectorProps {
  /** Plans served by the backend budget config (source of truth). */
  foodPlans: FoodPlan[]
  /** The selected plan id, or null for "any plan" when allowed. */
  selectedId: FoodPlanLevel | null
  onSelect: (id: FoodPlanLevel) => void
  /** When true, an unconstrained "Any plan" card is shown first. */
  showAnyOption?: boolean
  /** Clears the plan selection; required alongside `showAnyOption`. */
  onSelectAny?: () => void
}

/** Single-choice food plan cards (Any / Budget / Standard / Premium). */
export function FoodPlanSelector({
  foodPlans,
  selectedId,
  onSelect,
  showAnyOption = false,
  onSelectAny,
}: FoodPlanSelectorProps) {
  const anySelected = selectedId === null && showAnyOption

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${
        showAnyOption ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
      }`}
    >
      {showAnyOption ? (
        <button
          type="button"
          onClick={onSelectAny}
          aria-pressed={anySelected}
          className={`flex flex-col gap-2 rounded-xl border p-5 text-left transition-colors ${
            anySelected
              ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/30'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold text-slate-900">Any plan</span>
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                anySelected ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
              }`}
            >
              {anySelected ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
            </span>
          </span>
          <span className="text-sm text-slate-600">
            Let the optimizer weigh every plan against your budget.
          </span>
        </button>
      ) : null}

      {foodPlans.map((plan) => {
        const selected = plan.id === selectedId
        return (
          <button
            key={plan.id}
            type="button"
            onClick={() => onSelect(plan.id)}
            aria-pressed={selected}
            className={`flex flex-col gap-2 rounded-xl border p-5 text-left transition-colors ${
              selected
                ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/30'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="text-base font-semibold text-slate-900">{plan.name}</span>
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  selected ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
                }`}
              >
                {selected ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
              </span>
            </span>
            {plan.perPersonPerDay > 0 ? (
              <span className="text-sm font-semibold text-sky-700">
                {formatINR(plan.perPersonPerDay)}
                <span className="font-normal text-slate-500"> / person / day</span>
              </span>
            ) : null}
            {plan.description ? (
              <span className="text-sm text-slate-600">{plan.description}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}