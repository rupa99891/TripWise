import { Fragment } from 'react'
import type { ReactNode } from 'react'
import type { UseOnceResult } from '../../hooks/useOnce'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'

interface SectionResultsProps<T> {
  result: UseOnceResult<T[]>
  loadingLabel: string
  emptyLabel: string
  errorMessage: string
  getKey: (item: T) => string
  renderItem: (item: T) => ReactNode
}

/** Loading/error/empty states plus a responsive grid for one detail section. */
export function SectionResults<T>({
  result,
  loadingLabel,
  emptyLabel,
  errorMessage,
  getKey,
  renderItem,
}: SectionResultsProps<T>) {
  if (result.phase === 'loading') return <LoadingState label={loadingLabel} />
  if (result.phase === 'error') {
    return <ErrorState message={errorMessage} onRetry={result.reload} />
  }
  if (!result.data || result.data.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 shadow-sm">
        {emptyLabel}
      </p>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {result.data.map((item) => (
        <Fragment key={getKey(item)}>{renderItem(item)}</Fragment>
      ))}
    </div>
  )
}