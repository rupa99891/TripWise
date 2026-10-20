import { Link } from 'react-router-dom'

/** Bottom footer bar. */
export function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col items-center justify-between gap-3 py-8 text-sm text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-teal-600 text-[10px] font-bold text-white">
            TW
          </span>
          <p>
            © {new Date().getFullYear()} TripWise — AI-Powered Smart Tour Plan Optimizer
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/explore" className="transition-colors hover:text-sky-600">
            Explore
          </Link>
          <Link to="/plan" className="transition-colors hover:text-sky-600">
            Plan a trip
          </Link>
          <span className="hidden sm:inline">Weather &amp; routing by Open-Meteo and OSRM</span>
        </div>
      </div>
    </footer>
  )
}