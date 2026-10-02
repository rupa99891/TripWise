import mongoose, { Schema, model } from 'mongoose'
import type { InferSchemaType, Model } from 'mongoose'

const attractionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    destination: {
      type: Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    category: { type: String, default: '' },
    entryFee: { type: Number, required: true, min: 0 },
    rating: { type: Number, required: true, min: 0, max: 5 },
    image: { type: String, default: '' },
    openingTime: { type: String, default: '' },
    closingTime: { type: String, default: '' },
  },
  { timestamps: true },
)

export type Attraction = InferSchemaType<typeof attractionSchema>

export const AttractionModel: Model<Attraction> =
  (mongoose.models.Attraction as Model<Attraction> | undefined) ??
  model<Attraction>('Attraction', attractionSchema)