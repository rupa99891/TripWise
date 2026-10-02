import { Types } from 'mongoose'
import {
  AttractionModel,
  DestinationModel,
  HotelModel,
  RestaurantModel,
  TripModel,
  type Trip,
} from '../models/index.js'
import type { Paginated, PaginationOptions } from '../types/index.js'
import { HttpError } from '../utils/http-error.js'
import { toPaginated } from '../utils/query.js'

export interface CreateTripInput {
  startingLocation: string
  destination: string
  travelers: number
  budget: number
  days: number
  preferences?: string[]
  foodPlan?: string
  numberOfRooms?: number
  numberOfNights?: number
  selectedHotel?: string
  selectedRestaurants?: string[]
  selectedAttractions?: string[]
}

async function assertExists(check: (id: string) => Promise<boolean>, id: string, label: string): Promise<void> {
  const found = await check(id)
  if (!found) {
    throw new HttpError(400, `${label} not found: ${id}`)
  }
}

export async function createTrip(input: CreateTripInput): Promise<Trip> {
  if (!input.destination) {
    throw new HttpError(400, 'destination is required')
  }
  if (!Types.ObjectId.isValid(input.destination)) {
    throw new HttpError(400, `Invalid destination id: ${input.destination}`)
  }

  const destination = await DestinationModel.findById(input.destination)
  if (!destination) {
    throw new HttpError(404, 'Destination not found')
  }

  if (input.selectedHotel) {
    await assertExists((id) => HotelModel.exists({ _id: id }).then(Boolean), input.selectedHotel, 'Selected hotel')
  }
  for (const id of input.selectedRestaurants ?? []) {
    await assertExists((restaurantId) => RestaurantModel.exists({ _id: restaurantId }).then(Boolean), id, 'Selected restaurant')
  }
  for (const id of input.selectedAttractions ?? []) {
    await assertExists((attractionId) => AttractionModel.exists({ _id: attractionId }).then(Boolean), id, 'Selected attraction')
  }

  const trip = await TripModel.create({
    startingLocation: input.startingLocation,
    destination: input.destination,
    travelers: input.travelers,
    budget: input.budget,
    days: input.days,
    preferences: input.preferences ?? [],
    foodPlan: input.foodPlan,
    numberOfRooms: input.numberOfRooms,
    numberOfNights: input.numberOfNights,
    selectedHotel: input.selectedHotel,
    selectedRestaurants: input.selectedRestaurants ?? [],
    selectedAttractions: input.selectedAttractions ?? [],
    itinerary: [],
  })

  return trip
}

export async function listTrips(params: PaginationOptions): Promise<Paginated<Trip>> {
  const total = await TripModel.countDocuments()
  const data = await TripModel.find()
    .sort({ createdAt: -1 })
    .skip((params.page - 1) * params.limit)
    .limit(params.limit)

  return toPaginated(data, total, params)
}

export async function getTripById(id: string): Promise<Trip> {
  if (!Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `Invalid trip id: ${id}`)
  }

  const trip = await TripModel.findById(id)
  if (!trip) {
    throw new HttpError(404, 'Trip not found')
  }

  return trip
}