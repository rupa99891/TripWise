/** Bottom footer bar. */
export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p>© {new Date().getFullYear()} TripWise — AI-Powered Smart Tour Plan Optimizer</p>
        <p>Weather, places &amp; routing data by Open-Meteo and OSRM</p>
      </div>
    </footer>
  )
}