import type { ItineraryGeneratedDay } from '../../types/api'
import { ItineraryActivity } from './ItineraryActivity'

interface ItineraryDayProps {
  day: ItineraryGeneratedDay
  /** Maps verified attraction ids to their names. */
  attractionNames?: Record<string, string>
}

const MEAL_LABELS = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
] as const

/** A visually separated single day of the generated itinerary. */
export function ItineraryDay({ day, attractionNames }: ItineraryDayProps) {
  const hasMeals = MEAL_LABELS.some((meal) => day.meals[meal.key] != null)

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-bold text-white">
            DAY {day.day}
          </span>
          {day.title ? <h3 className="text-lg font-semibold text-slate-900">{day.title}</h3> : null}
        </div>
        {day.stay.hotel ? (
          <span className="text-xs text-slate-500">
            Staying at <span className="font-medium text-slate-700">{day.stay.hotel}</span>
          </span>
        ) : null}
      </header>

      <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-3">
        <ItineraryActivity label="Morning" session={day.morning} attractionNames={attractionNames} />
        <ItineraryActivity
          label="Afternoon"
          session={day.afternoon}
          attractionNames={attractionNames}
        />
        <ItineraryActivity label="Evening" session={day.evening} attractionNames={attractionNames} />
      </div>

      {hasMeals ? (
        <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Meals</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm text-amber-900 sm:flex-row sm:flex-wrap sm:gap-x-6">
            {MEAL_LABELS.map((meal) => {
              const text = day.meals[meal.key]
              return text ? (
                <li key={meal.key}>
                  <span className="font-medium">{meal.label}:</span> {text}
                </li>
              ) : null
            })}
          </ul>
        </div>
      ) : null}

      {day.notes.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-1 text-sm text-slate-500">
          {day.notes.map((note) => (
            <li key={note}>· {note}</li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}