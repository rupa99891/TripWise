import type { Request, Response } from 'express'
import { createLocationService } from '../services/travel/location.service.js'
import type { LocationSearchResult } from '../services/travel/types.js'
import { queryNumber, queryString } from '../utils/query.js'

const locationService = createLocationService()

export async function searchLocations(
  req: Request,
  res: Response<LocationSearchResult>,
): Promise<void> {
  const result = await locationService.search(
    queryString(req.query.q) ?? '',
    queryNumber(req.query.limit),
  )
  res.status(200).json(result)
}