import type { WeatherReport } from '../../types/api'

interface WeatherCardProps {
  report?: WeatherReport | null
  isLoading?: boolean
}

function weatherLabel(condition: string | undefined): string {
  if (!condition) return 'N/A'
  const cleaned = condition
    .replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)
    .replace(/^ /, '')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

/** Live weather snapshot for a destination. */
export function WeatherCard({ report, isLoading = false }: WeatherCardProps) {
  const current = report?.current

  return (
    <div className="card gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Current weather
        </h3>
        {!isLoading && current ? (
          <span className="chip">{weatherLabel(current.condition)}</span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2.5 py-2 text-sm text-slate-500">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-sky-600"
          />
          Loading weather...
        </div>
      ) : !current ? (
        <p className="text-sm text-slate-500">
          Current weather is unavailable for this destination.
          {report ? ' A forecast is still available for planning.' : ''}
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="text-3xl">
              {weatherEmoji(current.condition)}
            </span>
            <p className="font-display text-4xl font-bold text-slate-900">
              {Math.round(current.temperature)}°C
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-x-6 gap-y-1 text-sm">
            <div>
              <dt className="text-slate-500">Wind</dt>
              <dd className="font-semibold text-slate-800">
                {current.windSpeed !== null ? `${current.windSpeed} km/h` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Rain</dt>
              <dd className="font-semibold text-slate-800">
                {current.precipitation !== null ? `${current.precipitation} mm` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Forecast</dt>
              <dd className="font-semibold text-slate-800">{report?.forecast.length ?? 0} days</dd>
            </div>
          </dl>
        </div>
      )}

      {!isLoading && report && !current ? (
        <p className="text-xs text-slate-400">
          Live conditions via {report.provider}
        </p>
      ) : null}
    </div>
  )
}

function weatherEmoji(condition: string | undefined): string {
  const key = (condition ?? '').toLowerCase()
  if (key.includes('rain')) return '🌧️'
  if (key.includes('snow')) return '❄️'
  if (key.includes('thunder') || key.includes('storm')) return '⛈️'
  if (key.includes('cloud')) return '☁️'
  if (key.includes('mist') || key.includes('fog') || key.includes('haze')) return '🌫️'
  return '☀️'
}