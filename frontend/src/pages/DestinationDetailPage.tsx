import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AttractionCard } from '../components/destination/AttractionCard'
import { HotelCard } from '../components/destination/HotelCard'
import { RestaurantCard } from '../components/destination/RestaurantCard'
import { Section } from '../components/destination/Section'
import { SectionResults } from '../components/destination/SectionResults'
import { ErrorState } from '../components/ui/ErrorState'
import { ImageWithFallback } from '../components/ui/ImageWithFallback'
import { LoadingState } from '../components/ui/LoadingState'
import { WeatherCard } from '../components/travel/WeatherCard'
import { useOnce } from '../hooks/useOnce'
import { fetchAttractions } from '../services/api/attractions'
import { fetchDestination } from '../services/api/destinations'
import { fetchHotels } from '../services/api/hotels'
import { fetchRestaurants } from '../services/api/restaurants'
import { fetchWeather } from '../services/api/travel'
import type { Destination } from '../types/api'

function DestinationHero({ destination }: { destination: Destination }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="relative">
        <ImageWithFallback
          src={destination.image}
          alt={destination.name}
          className="h-72 w-full object-cover sm:h-96"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent"
        />
        <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 sm:left-8 sm:right-8">
          <div className="flex flex-col gap-1.5">
            <span className="badge badge-sky self-start bg-white/90 backdrop-blur">
              {destination.category}
            </span>
            <h1 className="font-display text-3xl font-bold text-white drop-shadow-sm sm:text-4xl lg:text-5xl">
              {destination.name}
            </h1>
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-200">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                />
              </svg>
              {destination.city}, {destination.country}
            </p>
          </div>
          <Link to={`/plan?destination=${destination._id}`} className="btn btn-primary btn-lg">
            Plan this trip
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </div>
      <div className="flex flex-col gap-3 px-5 py-6 sm:px-8">
        <p className="max-w-3xl leading-relaxed text-slate-700">{destination.description}</p>
      </div>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  )
}

/** Full destination detail view: hero, facts, hotels, restaurants, attractions. */
export function DestinationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const destinationId = id as string

  const loadDestination = useCallback(() => fetchDestination(destinationId), [destinationId])
  const loadHotels = useCallback(
    () => fetchHotels({ destination: destinationId, limit: 50 }).then((result) => result.data),
    [destinationId],
  )
  const loadRestaurants = useCallback(
    () =>
      fetchRestaurants({ destination: destinationId, limit: 50 }).then((result) => result.data),
    [destinationId],
  )
  const loadAttractions = useCallback(
    () =>
      fetchAttractions({ destination: destinationId, limit: 50 }).then((result) => result.data),
    [destinationId],
  )
  const loadWeather = useCallback(
    () => fetchWeather({ destination: destinationId }),
    [destinationId],
  )

  const destination = useOnce(loadDestination)
  const hotels = useOnce(loadHotels)
  const restaurants = useOnce(loadRestaurants)
  const attractions = useOnce(loadAttractions)
  const weather = useOnce(loadWeather)

  return (
    <section className="flex flex-col gap-10">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 self-start rounded-full text-sm font-semibold text-slate-600 transition-colors hover:text-sky-600"
      >
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back to Explore
      </Link>

      {destination.phase === 'loading' ? <LoadingState label="Loading destination..." /> : null}

      {destination.phase === 'error' ? (
        <ErrorState message="Unable to load destination. Please try again." onRetry={destination.reload} />
      ) : null}

      {destination.phase === 'ready' && destination.data ? (
        <>
          <DestinationHero destination={destination.data} />

          <Section title="Things to know" subtitle="Quick facts about this destination">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Fact label="City" value={destination.data.city} />
              <Fact label="Country" value={destination.data.country} />
              <Fact label="Category" value={destination.data.category} />
              <Fact
                label="Coordinates"
                value={`${destination.data.latitude.toFixed(2)}, ${destination.data.longitude.toFixed(2)}`}
              />
            </dl>
          </Section>

          <Section title="Weather" subtitle="Current conditions at this destination">
            {weather.phase === 'loading' ? <LoadingState label="Loading weather..." /> : null}
            {weather.phase === 'error' ? (
              <ErrorState message="Unable to load weather right now." onRetry={weather.reload} />
            ) : null}
            {weather.phase === 'ready' && weather.data ? (
              <WeatherCard report={weather.data} />
            ) : null}
          </Section>

          <Section title="Where to stay" subtitle="Hotels in and around this destination">
            <SectionResults
              result={hotels}
              loadingLabel="Loading hotels..."
              emptyLabel="No hotels listed for this destination yet."
              errorMessage="Unable to load hotels. Please try again."
              getKey={(hotel) => hotel._id}
              renderItem={(hotel) => <HotelCard hotel={hotel} />}
            />
          </Section>

          <Section title="Where to eat" subtitle="Restaurants and local flavours">
            <SectionResults
              result={restaurants}
              loadingLabel="Loading restaurants..."
              emptyLabel="No restaurants listed for this destination yet."
              errorMessage="Unable to load restaurants. Please try again."
              getKey={(restaurant) => restaurant._id}
              renderItem={(restaurant) => <RestaurantCard restaurant={restaurant} />}
            />
          </Section>

          <Section title="Things to do" subtitle="Attractions and experiences">
            <SectionResults
              result={attractions}
              loadingLabel="Loading attractions..."
              emptyLabel="No attractions listed for this destination yet."
              errorMessage="Unable to load attractions. Please try again."
              getKey={(attraction) => attraction._id}
              renderItem={(attraction) => <AttractionCard attraction={attraction} />}
            />
          </Section>
        </>
      ) : null}
    </section>
  )
}
