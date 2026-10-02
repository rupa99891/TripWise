import type { Request, Response } from 'express'
import { generateItinerary } from '../services/ai/itinerary.service.js'

export async function generateItineraryHandler(req: Request, res: Response): Promise<void> {
  const output = await generateItinerary(req.body)
  res.status(200).json(output)
}