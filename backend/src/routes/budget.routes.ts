import { Router } from 'express'
import {
  calculateBudgetHandler,
  getBudgetConfigHandler,
} from '../controllers/budget.controller.js'

const router = Router()

router.get('/config', getBudgetConfigHandler)
router.post('/calculate', calculateBudgetHandler)

export default router