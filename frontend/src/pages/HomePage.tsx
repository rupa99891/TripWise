import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useHealthCheck } from '../hooks/useHealthCheck'

const WORKFLOW = [
  {
    step: '01',
    title: 'Explore',
    description: 'Discover hand-curated destinations across India.',
    to: '/explore',
  },
  {
    step: '02',
    title: 'Optimize',
    description: 'Pick the best hotel, food plan and attractions.',
    to: '/plan',
  },
  {
    step: '03',
    title: 'Budget',
    description: 'Finalise every rupee against your total budget.',
    to: '/budget',
  },
  {
    step: '04',
    title: 'AI itinerary',
    description: 'Get a verified, day-wise travel plan.',
    to: '/itinerary',
  },
  {
    step: '05',
    title: 'Save trip',
    description: 'Keep it forever in My Trips.',
    to: '/my-trips',
  },
]

const FEATURES = [
  {
    title: 'Destination discovery',
    description:
      'Browse destinations by category, city or country and instantly load their hotels, restaurants, attractions and live weather.',

    cta: 'Explore destinations',
    href: '/explore',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
      />
    ),
  },
  {
    title: 'Smart optimization',
    description:
      'The optimizer scores every hotel × food-plan × attraction combination with transparent rules — no hidden heuristics.',
    cta: 'Run the optimizer',
    href: '/plan',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"
      />
    ),
  },
  {
    title: 'Transparent budgeting',
    description:
      'Every line — accommodation, food, attractions, transport, miscellaneous — is recomputed from real database prices.',
    cta: 'Plan the budget',
    href: '/budget',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    ),
  },
  {
    title: 'Verified AI itineraries',
    description:
      'A day-wise plan built from your saved trip only — prices, attractions and hotels are verified, never invented.',
    cta: 'Generate an itinerary',
    href: '/itinerary',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42"
      />
    ),
  },
  {
    title: 'Saved trips',
    description:
      'Every trip you finalise is stored — reopen it in the planner, regenerate the itinerary or just revisit the plan.',
    cta: 'View my trips',
    href: '/my-trips',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"
      />
    ),
  },
]

function HealthPill() {
  const health = useHealthCheck()

  if (health.state === 'loading') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-sky-100 ring-1 ring-inset ring-white/20">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-200" />
        Checking backend…
      </span>
    )
  }

  if (health.state === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-200 ring-1 ring-inset ring-rose-400/30">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-300" />
        Backend unreachable
      </span>
    )
  }

  const ok = health.data.status === 'ok' && health.data.database === 'connected'
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-sky-100 ring-1 ring-inset ring-white/20">
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} />
      {ok ? 'Live · backend connected' : 'Service degraded'}
    </span>
  )
}

function FeatureIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-600/10">
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
      >
        {children}
      </svg>
    </span>
  )
}

/** Home page: brand hero, workflow, feature sections and system status. */
export function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero ------------------------------------------------------------- */}
      <section className="relative -mt-8 w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] overflow-hidden min-h-[85vh] sm:-mt-10 sm:min-h-[88vh] lg:min-h-[90vh] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')] bg-cover bg-center bg-no-repeat"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-slate-950/85 to-sky-950/75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,255,255,0.14),transparent_45%)]"
        />

        <div className="relative mx-auto flex h-full min-h-[85vh] max-w-7xl flex-col justify-center gap-6 px-4 py-16 sm:min-h-[88vh] sm:px-6 sm:py-20 lg:min-h-[90vh] lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="eyebrow text-sky-300">AI-powered tour planning</span>
          </div>

          <h1 className="max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Plan smarter trips with <span className="text-sky-300">TripWise</span>
          </h1>

          <p className="max-w-2xl text-lg leading-relaxed text-sky-100/90">
            Discover destinations, compare hotels, food and attractions, and generate verified
            day-wise itineraries that fit your budget — all in one place.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/explore"
              className="btn btn-lg bg-white text-sky-900 shadow-lg shadow-sky-950/30 hover:bg-sky-50"
            >
              Explore destinations
            </Link>
            <Link
              to="/plan"
              className="btn btn-lg border border-white/30 bg-white/10 text-white backdrop-blur hover:border-white/50 hover:bg-white/15"
            >
              Plan a trip
            </Link>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-sky-100/80">
            {[
              'Verified data, no fiction',
              'Transparent budgets',
              'Live weather & distance',
            ].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-sky-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* System health ----------------------------------------------------- */}
      <div className="mt-4 flex justify-center sm:justify-end">
        <HealthPill />
      </div>

      {/* Workflow ---------------------------------------------------------- */}
      <section className="mt-10 flex flex-col gap-8 sm:mt-12 lg:mt-16">
        <div className="flex flex-col items-start gap-2">
          <span className="eyebrow text-sky-600">How it works</span>
          <h2 className="section-heading">From idea to itinerary in five steps</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
            A single connected workflow — every step carries your choices forward, no re-entry.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW.map((item) => (
            <Link
              key={item.step}
              to={item.to}
              className="card card-interactive group gap-3 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 font-display text-sm font-bold text-white shadow-sm shadow-sky-900/20">
                  {item.step}
                </span>
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12l-7.5 7.5M21 12H3" />
                </svg>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Features ----------------------------------------------------------- */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-col items-start gap-2">
          <span className="eyebrow text-sky-600">What you get</span>
          <h2 className="section-heading">Built for every step of the journey</h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="card card-interactive flex flex-col gap-3 p-6">
              <FeatureIcon>{feature.icon}</FeatureIcon>
              <h3 className="font-display text-lg font-bold text-slate-900">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{feature.description}</p>
              <Link to={feature.href} className="link-arrow mt-auto pt-3">
                {feature.cta}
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
            </article>
          ))}

          <article className="flex flex-col justify-center gap-3 rounded-2xl bg-gradient-to-br from-sky-600 to-teal-600 p-6 text-white shadow-lg shadow-sky-900/20">
            <h3 className="font-display text-xl font-bold">Ready when you are</h3>
            <p className="text-sm leading-relaxed text-sky-50">
              Start with a destination, or jump straight into the optimizer and let TripWise shape
              the trip around your budget.
            </p>
            <Link
              to="/plan"
              className="btn mt-1 bg-white text-sky-800 shadow-sm hover:bg-sky-50"
            >
              Start planning now
            </Link>
          </article>
        </div>
      </section>
    </div>
  )
}
