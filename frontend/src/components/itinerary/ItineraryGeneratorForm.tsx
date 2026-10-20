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
    <form onSubmit={handleSubmit} className="card gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-base font-bold text-slate-900">
          Personalize the itinerary
        </h2>
        <p className="text-sm text-slate-500">
          These preferences influence how the AI arranges your verified plan. Prices, attractions
          and the hotel are never changed by it.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="label" htmlFor="itinerary-pace">
            Pace <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <select id="itinerary-pace" value={pace} onChange={handlePace} className="select">
            <option value="">Balanced (recommended)</option>
            <option value="relaxed">Relaxed — lighter days, more free time</option>
            <option value="balanced">Balanced — a moderate mix</option>
            <option value="active">Active — full days</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="label" htmlFor="itinerary-interests">
            Interests <span className="font-normal normal-case text-slate-400">(comma separated)</span>
          </label>
          <input
            id="itinerary-interests"
            type="text"
            value={interests}
            onChange={(event) => setInterests(event.target.value)}
            placeholder="e.g. Temples, Trekking, Local food"
            className="input"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="label" htmlFor="itinerary-food">
          Food preference <span className="font-normal normal-case text-slate-400">(optional)</span>
        </label>
        <input
          id="itinerary-food"
          type="text"
          value={foodPreference}
          onChange={(event) => setFoodPreference(event.target.value)}
          placeholder="e.g. Vegetarian, street food, no seafood"
          className="input"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="label" htmlFor="itinerary-requests">
          Special requests <span className="font-normal normal-case text-slate-400">(optional)</span>
        </label>
        <textarea
          id="itinerary-requests"
          value={specialRequests}
          onChange={(event) => setSpecialRequests(event.target.value)}
          rows={2}
          placeholder="e.g. Light walking only, avoid late-night activities"
          className="input resize-none"
        />
      </div>

      <button type="submit" disabled={busy} className="btn btn-primary w-fit">
        {busy ? 'Generating...' : submitLabel}
      </button>
    </form>
  )
}