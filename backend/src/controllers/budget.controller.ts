import type { Request, Response } from 'express'
import {
  calculateTripBudget,
  getBudgetConfig,
  type BudgetCalculationResponse,
  type BudgetConfigResponse,
} from '../services/budget.service.js'

export async function getBudgetConfigHandler(
  _req: Request,
  res: Response<BudgetConfigResponse>,
): Promise<void> {
  res.status(200).json(getBudgetConfig())
}

export async function calculateBudgetHandler(
  req: Request,
  res: Response<BudgetCalculationResponse>,
): Promise<void> {
  const result = await calculateTripBudget(req.body)
  res.status(200).json(result)
}