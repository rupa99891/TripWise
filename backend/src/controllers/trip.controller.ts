import type { Request, Response } from 'express'
import type { Trip } from '../models/index.js'
import { createTrip, getTripById, listTrips } from '../services/trip.service.js'
import type { CreateTripInput } from '../services/trip.service.js'
import type { Paginated } from '../types/index.js'
import { parsePagination } from '../utils/query.js'

export async function createTripHandler(req: Request, res: Response<Trip>): Promise<void> {
  const trip = await createTrip(req.body as CreateTripInput)
  res.status(201).json(trip)
}

export async function getTrips(req: Request, res: Response<Paginated<Trip>>): Promise<void> {
  const pagination = parsePagination(req.query.page, req.query.limit)
  const result = await listTrips(pagination)
  res.status(200).json(result)
}

export async function getTrip(
  req: Request<{ id: string }>,
  res: Response<Trip>,
): Promise<void> {
  const trip = await getTripById(req.params.id)
  res.status(200).json(trip)
}