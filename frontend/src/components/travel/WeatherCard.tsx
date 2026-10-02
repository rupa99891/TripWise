import type { WeatherReport } from '../../types/api'

interface WeatherCardProps {
  report: WeatherReport
}

/** Compact current-weather + short-forecast card for the destination detail page. */
export function WeatherCard({ report }: WeatherCardProps) {
  const { location, current, forecast } = report

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Current weather in {location.name}
          </p>
          {current ? (
            <p className="mt-1 text-3xl font-bold text-slate-900">
              {current.temperature.toFixed(1)}°C
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Not available</p>
          )}
        </div>
        {current ? (
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
            {current.condition}
          </span>
        ) : null}
      </div>

      {current ? (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Precipitation
            </dt>
            <dd className="font-semibold text-slate-900">
              {current.precipitation != null ? `${current.precipitation} mm` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Wind</dt>
            <dd className="font-semibold text-slate-900">
              {current.windSpeed != null ? `${current.windSpeed} km/h` : '—'}
            </dd>
          </div>
        </dl>
      ) : null}

      {forecast.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Next {forecast.length} day(s)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {forecast.map((day) => (
              <div key={day.date} className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-700">
                  {new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {Math.round(day.temperatureMax)}° / {Math.round(day.temperatureMin)}°
                </p>
                <p className="text-xs text-slate-600">{day.condition}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-4 text-xs text-slate-400">
        {location.latitude.toFixed(2)}, {location.longitude.toFixed(2)} ·{' '}
        {location.timezone ?? 'timezone unknown'} · via {report.provider}
        {report.cached ? ' · cached' : ''} · updated{' '}
        {new Date(report.fetchedAt).toLocaleString()}
      </p>
    </div>
  )
}