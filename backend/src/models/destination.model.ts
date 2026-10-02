import mongoose, { Schema, model } from 'mongoose'
import type { InferSchemaType, Model } from 'mongoose'

export const DESTINATION_CATEGORIES = [
  'Nature',
  'Beach',
  'Hill Station',
  'Heritage',
  'Adventure',
  'Spiritual',
  'City',
  'Wildlife',
] as const

const destinationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, enum: DESTINATION_CATEGORIES },
    image: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { timestamps: true },
)

export type Destination = InferSchemaType<typeof destinationSchema>

export const DestinationModel: Model<Destination> =
  (mongoose.models.Destination as Model<Destination> | undefined) ??
  model<Destination>('Destination', destinationSchema)