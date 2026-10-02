interface FilterPanelProps {
  city: string
  country: string
  onCityChange: (value: string) => void
  onCountryChange: (value: string) => void
  onClear: () => void
  hasActiveFilters: boolean
}

/** Secondary filters for city and country, passed through to the backend. */
export function FilterPanel({
  city,
  country,
  onCityChange,
  onCountryChange,
  onClear,
  hasActiveFilters,
}: FilterPanelProps) {
  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100 sm:w-48'

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="city-filter" className="text-xs font-medium text-slate-500">
          City
        </label>
        <input
          id="city-filter"
          type="text"
          value={city}
          onChange={(event) => onCityChange(event.target.value)}
          placeholder="Any city"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="country-filter" className="text-xs font-medium text-slate-500">
          Country
        </label>
        <input
          id="country-filter"
          type="text"
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
          placeholder="e.g. India"
          className={inputClass}
        />
      </div>
      {hasActiveFilters ? (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
        >
          Clear Filters
        </button>
      ) : null}
    </div>
  )
}