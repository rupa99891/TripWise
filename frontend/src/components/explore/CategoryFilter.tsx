import { DESTINATION_CATEGORIES } from '../../types/api'

const CATEGORY_OPTIONS = ['All', ...DESTINATION_CATEGORIES]

interface CategoryFilterProps {
  value: string
  onChange: (category: string) => void
}

/** Horizontal category chip row; "All" clears the selection. */
export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  return (
    <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
      {CATEGORY_OPTIONS.map((option) => {
        const isActive = option === 'All' ? value === '' : value === option
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option === 'All' ? '' : option)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              isActive
                ? 'bg-sky-600 text-white shadow-sm shadow-sky-900/20'
                : 'border border-slate-200 bg-white text-slate-600 shadow-sm hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}