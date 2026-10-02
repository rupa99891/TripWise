import type { Request, Response } from 'express'
import { getHealthSnapshot } from '../services/health.service.js'
import type { HealthResponse } from '../types/index.js'

export function getHealth(_req: Request, res: Response<HealthResponse>): void {
  res.status(200).json(getHealthSnapshot())
}