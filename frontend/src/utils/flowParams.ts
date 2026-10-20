import type { FoodPlanLevel, OptimizerPlan, OptimizerResponse } from '../types/api'

export interface BudgetFlowParams {
  destination: string
  start: string
  travelers: number
  days: number
  budget: number
  transport?: number
  misc?: number
  hotel: string
  food: FoodPlanLevel
  attractions: string[]
}

export function buildPlanToBudgetParams(input: {
  response: OptimizerResponse
  plan: OptimizerPlan
  startingLocation: string
}): URLSearchParams {
  const { response, plan, startingLocation } = input
  const params = new URLSearchParams()
  params.set('destination', response.input.destinationId)
  const start = startingLocation.trim()
  if (start !== '') params.set('start', start)
  params.set('travelers', String(response.input.travelers))
  params.set('days', String(response.input.days))
  params.set('budget', String(response.input.totalBudget))
  if (response.input.transportBudget != null) {
    params.set('transport', String(response.input.transportBudget))
  }
  params.set('hotel', plan.hotel._id)
  params.set('food', plan.foodPlan.id)
  if (plan.attractions.length > 0) {
    params.set('attractions', plan.attractions.map((attraction) => attraction._id).join(','))
  }
  return params
}

const FOOD_PLAN_LEVELS: readonly FoodPlanLevel[] = ['budget', 'standard', 'premium']

export function parseBudgetParams(params: URLSearchParams): BudgetFlowParams {
  const travelers = Number(params.get('travelers') ?? '')
  const days = Number(params.get('days') ?? '')
  const rawBudget = params.get('budget')
  const budget = rawBudget != null && Number.isFinite(Number(rawBudget)) ? Number(rawBudget) : 30000
  const transportRaw = params.get('transport')
  const miscRaw = params.get('misc')
  const foodRaw = params.get('food')
  const food: FoodPlanLevel = FOOD_PLAN_LEVELS.includes(foodRaw as FoodPlanLevel)
    ? (foodRaw as FoodPlanLevel)
    : 'standard'
  return {
    destination: params.get('destination') ?? '',
    start: params.get('start') ?? '',
    travelers: Number.isInteger(travelers) && travelers > 0 ? travelers : 2,
    days: Number.isInteger(days) && days > 0 ? days : 3,
    budget,
    transport:
      transportRaw != null && Number.isFinite(Number(transportRaw)) ? Number(transportRaw) : undefined,
    misc: miscRaw != null && Number.isFinite(Number(miscRaw)) ? Number(miscRaw) : undefined,
    hotel: params.get('hotel') ?? '',
    food,
    attractions: (params.get('attractions') ?? '').split(',').filter(Boolean),
  }
}