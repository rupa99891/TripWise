import mongoose, { Schema, model } from 'mongoose'
import type { InferSchemaType, Model } from 'mongoose'

const restaurantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    destination: {
      type: Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    cuisine: { type: [String], default: [] },
    averageCostPerPerson: { type: Number, required: true, min: 0 },
    rating: { type: Number, required: true, min: 0, max: 5 },
    image: { type: String, default: '' },
    famousFor: { type: [String], default: [] },
  },
  { timestamps: true },
)

export type Restaurant = InferSchemaType<typeof restaurantSchema>

export const RestaurantModel: Model<Restaurant> =
  (mongoose.models.Restaurant as Model<Restaurant> | undefined) ??
  model<Restaurant>('Restaurant', restaurantSchema)