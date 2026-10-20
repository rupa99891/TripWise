import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

const navItems = [
  { to: '/explore', label: 'Explore' },
  { to: '/plan', label: 'Plan' },
  { to: '/budget', label: 'Budget' },
  { to: '/itinerary', label: 'Itinerary' },
  { to: '/my-trips', label: 'My Trips' },
]

function BrandMark() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-600 shadow-md shadow-sky-900/20">
      <svg
        aria-hidden="true"
        className="h-5 w-5 text-white"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M6 12 3.3 7.7a2.6 2.6 0 0 1 2.9-3.9 26.6 26.6 0 0 1 13.5 5.5 2.6 2.6 0 0 1-1.4 4.6H11m-5 0H3.6a2.6 2.6 0 0 0-2.4 3.7L5 21m12-9a7.5 7.5 0 1 1-15 0m15 0a7.5 7.5 0 0 0-12-8.8"
        />
      </svg>
    </span>
  )
}

/** Top navigation bar with active-page indication and a responsive menu. */
export function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2.5"
          aria-label="TripWise home"
        >
          <BrandMark />
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              TripWise
            </span>
            <span className="text-[11px] font-medium text-slate-500">Smart trips, planned</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm shadow-sky-900/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/plan" className="btn btn-primary hidden sm:inline-flex">
            Plan a trip
          </Link>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="btn btn-secondary p-2 lg:hidden"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5m-16.5 5.25h16.5m-16.5 5.25h16.5"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <nav
          aria-label="Mobile"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-sky-50 text-sky-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/plan"
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-2 sm:hidden"
            >
              Plan a trip
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  )
}