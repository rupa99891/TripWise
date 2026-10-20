interface SpinnerProps {
  label?: string
}

/** Loading indicator with a smooth track spinner. */
export function Spinner({ label = 'Loading...' }: SpinnerProps) {
  return (
    <div role="status" className="flex items-center gap-2.5 text-sm text-slate-500">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-sky-600"
      />
      <span>{label}</span>
    </div>
  )
}