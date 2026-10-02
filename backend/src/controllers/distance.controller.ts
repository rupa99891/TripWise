import type { Request, Response } from 'express'
import { createDistanceService } from '../services/travel/distance.service.js'
import type { TravelDistance, TravelMode } from '../services/travel/types.js'
import { queryNumber, queryString } from '../utils/query.js'

const distanceService = createDistanceService()

export async function getDistance(
  req: Request,
  res: Response<TravelDistance>,
): Promise<void> {
  const result = await distanceService.getDistance({
    origin: queryString(req.query.origin),
    destination: queryString(req.query.destination),
    originLatitude: queryNumber(req.query.originLatitude),
    originLongitude: queryNumber(req.query.originLongitude),
    destinationLatitude: queryNumber(req.query.destinationLatitude),
    destinationLongitude: queryNumber(req.query.destinationLongitude),
    mode: queryString(req.query.mode) as TravelMode | undefined,
  })
  res.status(200).json(result)
}