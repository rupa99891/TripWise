import { Types } from 'mongoose'
import { RestaurantModel, type Restaurant } from '../models/index.js'
import type { Paginated, PaginationOptions } from '../types/index.js'
import { HttpError } from '../utils/http-error.js'
import { toPaginated } from '../utils/query.js'

export interface ListRestaurantsParams extends PaginationOptions {
  destination?: string
}

export async function listRestaurants(
  params: ListRestaurantsParams,
): Promise<Paginated<Restaurant>> {
  const filter: { destination?: string } = {}

  if (params.destination) {
    if (!Types.ObjectId.isValid(params.destination)) {
      throw new HttpError(400, `Invalid destination id: ${params.destination}`)
    }
    filter.destination = params.destination
  }

  const queryFilter = filter as unknown as never
  const total = await RestaurantModel.countDocuments(queryFilter)
  const data = await RestaurantModel.find(queryFilter)
    .skip((params.page - 1) * params.limit)
    .limit(params.limit)

  return toPaginated(data, total, params)
}