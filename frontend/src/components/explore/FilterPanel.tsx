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
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-40 flex-col gap-1.5">
        <label htmlFor="city-filter" className="label">
          City
        </label>
        <input
          id="city-filter"
          type="text"
          value={city}
          onChange={(event) => onCityChange(event.target.value)}
          placeholder="Any city"
          className="input"
        />
      </div>
      <div className="flex min-w-40 flex-col gap-1.5">
        <label htmlFor="country-filter" className="label">
          Country
        </label>
        <input
          id="country-filter"
          type="text"
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
          placeholder="e.g. India"
          className="input"
        />
      </div>
      {hasActiveFilters ? (
        <button type="button" onClick={onClear} className="btn btn-secondary">
          Clear filters
        </button>
      ) : null}
    </div>
  )
}