import { Types } from 'mongoose'
import { DestinationModel, type Destination } from '../models/index.js'
import type { DestinationFilters, Paginated, PaginationOptions } from '../types/index.js'
import { HttpError } from '../utils/http-error.js'
import { escapeRegExp, toPaginated } from '../utils/query.js'

export interface ListDestinationsParams extends DestinationFilters, PaginationOptions {}

/** Readable filter shape used to build the MongoDB query. */
interface DestinationConditions {
  name?: RegExp
  category?: RegExp
  city?: RegExp
  country?: RegExp
  $or?: Array<{ name: RegExp } | { city: RegExp } | { country: RegExp }>
}

function buildDestinationFilter(params: DestinationFilters): DestinationConditions {
  const filter: DestinationConditions = {}

  if (params.search) {
    const search = new RegExp(escapeRegExp(params.search), 'i')
    filter.$or = [{ name: search }, { city: search }, { country: search }]
  }
  if (params.category) {
    filter.category = new RegExp(`^${escapeRegExp(params.category)}$`, 'i')
  }
  if (params.city) {
    filter.city = new RegExp(escapeRegExp(params.city), 'i')
  }
  if (params.country) {
    filter.country = new RegExp(escapeRegExp(params.country), 'i')
  }

  return filter
}

export async function listDestinations(
  params: ListDestinationsParams,
): Promise<Paginated<Destination>> {
  const filter = buildDestinationFilter(params)
  // Mongoose v9 does not expose its QueryFilter type; the local interface
  // is structurally compatible, hence the single adapter cast at the boundary.
  const queryFilter = filter as unknown as never
  const total = await DestinationModel.countDocuments(queryFilter)
  const data = await DestinationModel.find(queryFilter)
    .skip((params.page - 1) * params.limit)
    .limit(params.limit)

  return toPaginated(data, total, params)
}

export async function getDestinationById(id: string): Promise<Destination> {
  if (!Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `Invalid destination id: ${id}`)
  }

  const destination = await DestinationModel.findById(id)
  if (!destination) {
    throw new HttpError(404, 'Destination not found')
  }

  return destination
}