import mongoose, { Schema, model } from 'mongoose'
import type { InferSchemaType, Model } from 'mongoose'

const tripSchema = new Schema(
  {
    startingLocation: { type: String, required: true, trim: true },
    destination: {
      type: Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
    },
    travelers: { type: Number, required: true, min: 1 },
    budget: { type: Number, required: true, min: 0 },
    days: { type: Number, required: true, min: 1 },
    preferences: { type: [String], default: [] },
    /**
     * Daily per-person food plan chosen for the trip (budget/standard/
     * premium). Optional and purely additive, so earlier trips keep working.
     */
    foodPlan: { type: String, trim: true },
    /**
     * Hotel cost is computed as `numberOfRooms x pricePerNight x
     * numberOfNights` (e.g. 4 travelers -> 2 rooms x Rs.2000 x 3 nights).
     * These fields keep the model ready for that calculation in a future
     * phase; the full budget optimizer is not implemented yet.
     */
    numberOfRooms: { type: Number, min: 1 },
    numberOfNights: { type: Number, min: 1 },
    selectedHotel: { type: Schema.Types.ObjectId, ref: 'Hotel' },
    selectedRestaurants: [{ type: Schema.Types.ObjectId, ref: 'Restaurant' }],
    selectedAttractions: [{ type: Schema.Types.ObjectId, ref: 'Attraction' }],
    itinerary: {
      type: [
        {
          day: { type: Number, required: true, min: 1 },
          title: { type: String, default: '' },
          activities: { type: [String], default: [] },
        },
      ],
      default: [],
    },
    /**
     * Phase 6: the validated, AI-planned day-wise itinerary produced by
     * POST /api/itinerary/generate. Stored as-is once validated and kept
     * in sync with the legacy lightweight `itinerary` array above.
     */
    generatedItinerary: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
)

export type Trip = InferSchemaType<typeof tripSchema>

export const TripModel: Model<Trip> =
  (mongoose.models.Trip as Model<Trip> | undefined) ?? model<Trip>('Trip', tripSchema)