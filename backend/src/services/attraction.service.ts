import { Types } from 'mongoose'
import { AttractionModel, type Attraction } from '../models/index.js'
import type { Paginated, PaginationOptions } from '../types/index.js'
import { HttpError } from '../utils/http-error.js'
import { toPaginated } from '../utils/query.js'

export interface ListAttractionsParams extends PaginationOptions {
  destination?: string
}

export async function listAttractions(
  params: ListAttractionsParams,
): Promise<Paginated<Attraction>> {
  const filter: { destination?: string } = {}

  if (params.destination) {
    if (!Types.ObjectId.isValid(params.destination)) {
      throw new HttpError(400, `Invalid destination id: ${params.destination}`)
    }
    filter.destination = params.destination
  }

  const queryFilter = filter as unknown as never
  const total = await AttractionModel.countDocuments(queryFilter)
  const data = await AttractionModel.find(queryFilter)
    .skip((params.page - 1) * params.limit)
    .limit(params.limit)

  return toPaginated(data, total, params)
}