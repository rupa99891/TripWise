import { Router } from 'express'
import { generateItineraryHandler } from '../controllers/itinerary.controller.js'

const router: Router = Router()

router.post('/generate', generateItineraryHandler)

export default router