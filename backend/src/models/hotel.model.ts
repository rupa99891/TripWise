import mongoose, { Schema, model } from 'mongoose'
import type { InferSchemaType, Model } from 'mongoose'

const hotelSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    destination: {
      type: Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    pricePerNight: { type: Number, required: true, min: 0 },
    rating: { type: Number, required: true, min: 0, max: 5 },
    roomsAvailable: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    amenities: { type: [String], default: [] },
  },
  { timestamps: true },
)

export type Hotel = InferSchemaType<typeof hotelSchema>

export const HotelModel: Model<Hotel> =
  (mongoose.models.Hotel as Model<Hotel> | undefined) ?? model<Hotel>('Hotel', hotelSchema)