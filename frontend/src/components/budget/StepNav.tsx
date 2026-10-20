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
    <ol className="flex flex-wrap items-center gap-2">
      {steps.map((label, index) => {
        const step = index + 1
        const active = step === current
        const reachable = step <= maxReached
        const completed = step < current
        return (
          <li key={label} className="flex items-center gap-2">
            <button
              type="button"
              aria-current={active ? 'step' : undefined}
              disabled={!reachable}
              onClick={() => onNavigate(step)}
              className={`flex items-center gap-2 rounded-full py-2 text-sm font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-sky-600 to-sky-700 px-4 text-white shadow-sm shadow-sky-900/25'
                  : reachable
                    ? 'border border-slate-300 bg-white px-4 text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                    : 'cursor-not-allowed bg-white/60 px-4 text-slate-400 ring-1 ring-inset ring-slate-200'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : completed
                      ? 'bg-sky-600 text-white'
                      : reachable
                        ? 'bg-slate-200 text-slate-600'
                        : 'bg-slate-100 text-slate-400'
                }`}
              >
                {completed ? (
                  <svg
                    aria-hidden="true"
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                ) : (
                  step
                )}
              </span>
              {label}
            </button>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className={`hidden h-px w-6 lg:block ${
                  step < current ? 'bg-sky-500' : 'bg-slate-200'
                }`}
              />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}