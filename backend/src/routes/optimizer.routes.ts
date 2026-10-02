import { Router } from 'express'
import { optimizeTripHandler } from '../controllers/optimizer.controller.js'

const router = Router()

router.post('/optimize', optimizeTripHandler)

export default router