import { Link } from 'react-router-dom'
import { Spinner } from '../components/ui/Spinner'
import { useHealthCheck } from '../hooks/useHealthCheck'

/** Home page: brand shell + live backend health indicator. */
export function HomePage() {
  const health = useHealthCheck()

  return (
    <section className="flex flex-col items-start gap-6 py-12">
      <span className="inline-flex items-center rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
        Destination discovery · live weather · AI itinerary · budget optimizer
      </span>
      <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
        Plan smarter trips with TripWise
      </h1>
      <p className="max-w-2xl text-lg text-slate-600">
        Discover destinations, compare hotels, food and attractions, and generate
        day-wise itineraries that fit your budget — all in one place.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/explore"
          className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
        >
          Explore Destinations
        </Link>
        <Link
          to="/plan"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
        >
          Plan a new trip
        </Link>
      </div>

      <div className="mt-4 w-full max-w-md rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-700">Backend status</h2>
        <div className="mt-2">
          {health.state === 'loading' && <Spinner label="Checking backend health..." />}
          {health.state === 'error' && (
            <p className="text-sm text-rose-600">Backend unreachable — {health.message}</p>
          )}
          {health.state === 'ok' && (
            <>
              <p
                className={`text-sm ${health.data.status === 'ok' ? 'text-emerald-600' : 'text-amber-600'}`}
              >
                Backend is {health.data.status} · uptime {Math.round(health.data.uptime)}s
              </p>
              <p
                className={`mt-1 text-sm ${health.data.database === 'connected' ? 'text-emerald-600' : 'text-rose-600'}`}
              >
                MongoDB {health.data.database}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}