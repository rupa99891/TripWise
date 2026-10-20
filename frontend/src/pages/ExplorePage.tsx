import { useState } from 'react'
import { CategoryFilter } from '../components/explore/CategoryFilter'
import { DestinationCard } from '../components/explore/DestinationCard'
import { FilterPanel } from '../components/explore/FilterPanel'
import { SearchBar } from '../components/explore/SearchBar'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { LoadingState } from '../components/ui/LoadingState'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useDestinations } from '../hooks/useDestinations'

const SEARCH_DEBOUNCE_MS = 350

interface DestinationResultsProps {
  search: string
  category: string
  city: string
  country: string
  onClearFilters: () => void
}

/** Renders the current query's loading/error/empty states and the grid. */
function DestinationResults({
  search,
  category,
  city,
  country,
  onClearFilters,
}: DestinationResultsProps) {
  const { destinations, phase, retry, total, hasMore, isLoadingMore, loadMore, loadMoreError } =
    useDestinations(search, category, city, country)

  if (phase === 'error') {
    return <ErrorState message="Unable to load destinations. Please try again." onRetry={retry} />
  }

  if (phase === 'loading') {
    return <LoadingState label="Loading destinations..." />
  }

  if (destinations.length === 0) {
    return (
      <EmptyState
        title="No destinations found"
        description="Try adjusting your search or clearing the active filters."
        action={
          <button type="button" onClick={onClearFilters} className="btn btn-primary btn-sm mt-1">
            Clear all filters
          </button>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Showing <span className="font-semibold text-slate-900">{destinations.length}</span> of{' '}
          <span className="font-semibold text-slate-900">{total}</span> destinations
        </p>
        {hasActiveFilter(search, category, city, country) ? (
          <button type="button" onClick={onClearFilters} className="btn btn-secondary btn-sm">
            Clear filters
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard key={destination._id} destination={destination} />
        ))}
      </div>

      {hasMore ? (
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoadingMore}
            className="btn btn-secondary"
          >
            {isLoadingMore ? 'Loading more...' : 'Load more destinations'}
          </button>
          {loadMoreError ? (
            <p className="text-sm text-rose-600">{loadMoreError} Click Load more to retry.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function hasActiveFilter(
  search: string,
  category: string,
  city: string,
  country: string,
): boolean {
  return search !== '' || category !== '' || city !== '' || country !== ''
}

/** Destination discovery: search, filters, load-more grid and result states. */
export function ExplorePage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('')
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS)

  const hasActiveFilters = search !== '' || category !== '' || city !== '' || country !== ''
  // Remount results whenever the effective query changes so pagination resets to page 1.
  const queryKey = [debouncedSearch, category, city, country].join('\u0000')

  function clearFilters() {
    setSearch('')
    setCategory('')
    setCity('')
    setCountry('')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <span className="eyebrow text-sky-600">Curated catalogue</span>
        <h1 className="page-title">Explore destinations</h1>
        <p className="page-subtitle">
          Search and filter our destination catalogue across India, then dive into live weather,
          stays, dining and things to do.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search destinations, cities or countries..."
        />
        <CategoryFilter value={category} onChange={setCategory} />
        <div className="border-t border-slate-100 pt-4">
          <FilterPanel
            city={city}
            country={country}
            onCityChange={setCity}
            onCountryChange={setCountry}
            onClear={clearFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </div>

      <DestinationResults
        key={queryKey}
        search={debouncedSearch}
        category={category}
        city={city}
        country={country}
        onClearFilters={clearFilters}
      />
    </div>
  )
}
