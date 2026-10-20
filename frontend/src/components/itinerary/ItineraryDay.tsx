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
    <article className="card gap-0 p-6">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-600 font-display text-sm font-bold text-white shadow-sm shadow-sky-900/20">
            {String(day.day).padStart(2, '0')}
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Day {day.day}
            </p>
            {day.title ? (
              <h3 className="font-display text-lg font-bold leading-tight text-slate-900">
                {day.title}
              </h3>
            ) : null}
          </div>
        </div>
        {day.stay.hotel ? (
          <span className="chip">
            Staying at <span className="ml-1 font-semibold text-slate-800">{day.stay.hotel}</span>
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
        <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-600/10">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Meals</p>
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
        <ul className="mt-4 flex flex-col gap-1.5 text-sm leading-relaxed text-slate-500">
          {day.notes.map((note) => (
            <li key={note} className="flex gap-2">
              <span aria-hidden="true" className="mt-0.5 text-sky-500">
                •
              </span>
              {note}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}