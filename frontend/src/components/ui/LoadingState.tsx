import { Spinner } from './Spinner'

interface LoadingStateProps {
  label?: string
}

/** Centered loading block used inside data regions. */
export function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex justify-center py-16">
      <Spinner label={label} />
    </div>
  )
}