interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

/** Friendly failure state with an optional retry action. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-rose-200 bg-rose-50 px-6 py-12 text-center">
      <p className="text-sm font-medium text-rose-700">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
        >
          Retry
        </button>
      ) : null}
    </div>
  )
}