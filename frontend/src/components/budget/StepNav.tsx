interface StepNavProps {
  current: number
  /** Highest step the user has reached; later steps stay locked. */
  maxReached: number
  onNavigate: (step: number) => void
  /** Custom step labels (defaults to the budget workflow's five steps). */
  steps?: string[]
}

const DEFAULT_STEPS = ['Trip details', 'Stay', 'Food', 'Attractions', 'Summary']

/** Horizontal step indicator for the trip planning workflow. */
export function StepNav({ current, maxReached, onNavigate, steps = DEFAULT_STEPS }: StepNavProps) {
  return (
    <ol className="flex flex-wrap gap-2">
      {steps.map((label, index) => {
        const step = index + 1
        const active = step === current
        const reachable = step <= maxReached
        return (
          <li key={label}>
            <button
              type="button"
              disabled={!reachable}
              onClick={() => onNavigate(step)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-sky-600 text-white'
                  : reachable
                    ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    : 'cursor-not-allowed bg-slate-100 text-slate-400'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  active ? 'bg-sky-700 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {step}
              </span>
              {label}
            </button>
          </li>
        )
      })}
    </ol>
  )
}