interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

/** Friendly failure state with an optional retry action. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
        <svg
          aria-hidden="true"
          className="h-6 w-6 text-rose-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m0 3.75h.008v.008H12v-.008Zm9-1.5a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
          />
        </svg>
      </span>
      <p className="max-w-md text-sm font-medium text-rose-700">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn btn-danger btn-sm">
          Try again
        </button>
      ) : null}
    </div>
  )
}