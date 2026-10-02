import { Fragment } from 'react'
import type { Attraction } from '../../types/api'
import { formatINR } from '../../utils/format'
import { sumUniqueEntryFees } from '../../utils/tripMath'
import { ImageWithFallback } from '../ui/ImageWithFallback'

interface AttractionSelectorProps {
  attractions: Attraction[]
  selectedIds: string[]
  onToggle: (id: string) => void
  travelers: number
}

/**
 * Multi-select attraction cards. Selection is inherently unique (toggling
 * the same card off removes it), and counts/fees are derived from the
 * actual database entry fees.
 */
export function AttractionSelector({
  attractions,
  selectedIds,
  onToggle,
  travelers,
}: AttractionSelectorProps) {
  const selected = attractions.filter((attraction) => selectedIds.includes(attraction._id))
  const feeTotal = sumUniqueEntryFees(selected.map((attraction) => attraction.entryFee))

  return (
    <div className="flex flex-col gap-4">
      {selected.length > 0 ? (
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">
            {selected.length} attraction{selected.length === 1 ? '' : 's'} selected
          </span>
          <span className="text-slate-400"> · </span>
          {formatINR(feeTotal)} per person
          <span className="text-slate-400"> · </span>
          {formatINR(feeTotal * travelers)} total
        </p>
      ) : (
        <p className="text-sm text-slate-500">No attractions selected yet.</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {attractions.map((attraction) => {
          const checked = selectedIds.includes(attraction._id)
          return (
            <Fragment key={attraction._id}>
              <label
                className={`flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-colors ${
                  checked
                    ? 'border-sky-500 ring-2 ring-sky-500/30'
                    : 'cursor-pointer border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="relative">
                  <ImageWithFallback
                    src={attraction.image}
                    alt={attraction.name}
                    className="h-32 w-full object-cover"
                  />
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(attraction._id)}
                    className="absolute right-3 top-3 h-5 w-5 rounded border-slate-300 bg-white text-sky-600 focus:ring-sky-500"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{attraction.name}</h3>
                    {attraction.category ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                        {attraction.category}
                      </span>
                    ) : null}
                  </div>
                  <p className="line-clamp-2 text-xs text-slate-600">{attraction.description}</p>
                  <p className="mt-auto pt-1 text-sm font-semibold text-slate-900">
                    {attraction.entryFee === 0
                      ? 'Free entry'
                      : `${formatINR(attraction.entryFee)} / person`}
                  </p>
                </div>
              </label>
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}