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
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
          >
            Clear Filters
          </button>
        }
      />
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard key={destination._id} destination={destination} />
        ))}
      </div>

      <div className="flex flex-col items-center gap-3 pt-2">
        <p className="text-sm text-slate-500">
          Showing {destinations.length} of {total} destinations
        </p>
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoadingMore}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoadingMore ? 'Loading more...' : 'Load More'}
          </button>
        ) : null}
        {loadMoreError ? (
          <p className="text-sm text-rose-600">{loadMoreError} Click Load More to retry.</p>
        ) : null}
      </div>
    </>
  )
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
    <section className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Explore destinations</h1>
        <p className="mt-1 text-slate-600">Search and filter destinations across India.</p>
      </div>

      <div className="flex flex-col gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search destinations, cities or countries..."
        />
        <CategoryFilter value={category} onChange={setCategory} />
        <FilterPanel
          city={city}
          country={country}
          onCityChange={setCity}
          onCountryChange={setCountry}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      <DestinationResults
        key={queryKey}
        search={debouncedSearch}
        category={category}
        city={city}
        country={country}
        onClearFilters={clearFilters}
      />
    </section>
  )
}