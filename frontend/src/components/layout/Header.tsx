import { Link, NavLink } from 'react-router-dom'

const navItems = [
  { to: '/explore', label: 'Explore' },
  { to: '/plan', label: 'Plan' },
  { to: '/budget', label: 'Budget' },
  { to: '/itinerary', label: 'Itinerary' },
  { to: '/my-trips', label: 'My Trips' },
]

/** Top navigation bar. */
export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="text-lg font-bold tracking-tight text-sky-600">
          TripWise
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-100 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}