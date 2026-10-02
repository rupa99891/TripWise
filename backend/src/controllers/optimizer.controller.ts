import type { Request, Response } from 'express'
import { optimizeTrip, type OptimizerResponse } from '../services/trip-optimizer.service.js'

export async function optimizeTripHandler(
  req: Request,
  res: Response<OptimizerResponse>,
): Promise<void> {
  const result = await optimizeTrip(req.body)
  res.status(200).json(result)
}