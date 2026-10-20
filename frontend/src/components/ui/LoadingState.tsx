import { Spinner } from './Spinner'

interface LoadingStateProps {
  label?: string
}

/** Centered loading block used inside data regions. */
export function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 shadow-sm">
      <Spinner label={label} />
    </div>
  )
}