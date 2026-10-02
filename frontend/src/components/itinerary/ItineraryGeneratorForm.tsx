import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { ItineraryPace } from '../../types/api'

/** The optional preferences compiled from the form and sent to the backend. */
export interface ItineraryGeneratorPreferences {
  pace?: ItineraryPace
  interests?: string[]
  foodPreference?: string
  specialRequests?: string
}

interface ItineraryGeneratorFormProps {
  busy: boolean
  submitLabel: string
  onSubmit: (preferences: ItineraryGeneratorPreferences) => void
}

/**
 * Collects planning preferences and triggers one explicit generation request
 * per click. Nothing fires on render or on field changes.
 */
export function ItineraryGeneratorForm({
  busy,
  submitLabel,
  onSubmit,
}: ItineraryGeneratorFormProps) {
  const [pace, setPace] = useState<ItineraryPace | ''>('')
  const [interests, setInterests] = useState('')
  const [foodPreference, setFoodPreference] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')

  function handlePace(event: ChangeEvent<HTMLSelectElement>) {
    setPace(event.target.value === '' ? '' : (event.target.value as ItineraryPace))
  }

  function buildPreferences(): ItineraryGeneratorPreferences {
    const preferences: ItineraryGeneratorPreferences = {}
    if (pace !== '') preferences.pace = pace
    const interestList = interests
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '')
    if (interestList.length > 0) preferences.interests = interestList
    if (foodPreference.trim() !== '') preferences.foodPreference = foodPreference.trim()
    if (specialRequests.trim() !== '') preferences.specialRequests = specialRequests.trim()
    return preferences
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    onSubmit(buildPreferences())
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h2 className="text-base font-semibold text-slate-900">Personalize the itinerary</h2>
        <p className="mt-1 text-sm text-slate-500">
          These preferences influence how the AI arranges your verified plan. Prices, attractions
          and the hotel are never changed by it.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pace <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <select
            value={pace}
            onChange={handlePace}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          >
            <option value="">Balanced (recommended)</option>
            <option value="relaxed">Relaxed — lighter days, more free time</option>
            <option value="balanced">Balanced — a moderate mix</option>
            <option value="active">Active — full days</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Interests <span className="font-normal normal-case text-slate-400">(comma separated)</span>
          </label>
          <input
            type="text"
            value={interests}
            onChange={(event) => setInterests(event.target.value)}
            placeholder="e.g. Temples, Trekking, Local food"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Food preference <span className="font-normal normal-case text-slate-400">(optional)</span>
        </label>
        <input
          type="text"
          value={foodPreference}
          onChange={(event) => setFoodPreference(event.target.value)}
          placeholder="e.g. Vegetarian, street food, no seafood"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Special requests <span className="font-normal normal-case text-slate-400">(optional)</span>
        </label>
        <textarea
          value={specialRequests}
          onChange={(event) => setSpecialRequests(event.target.value)}
          rows={2}
          placeholder="e.g. Light walking only, avoid late-night activities"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="w-fit rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? 'Generating...' : submitLabel}
      </button>
    </form>
  )
}