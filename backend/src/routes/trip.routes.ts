import { Router } from 'express'
import { createTripHandler, getTrip, getTrips } from '../controllers/trip.controller.js'

const router = Router()

router.get('/', getTrips)
router.post('/', createTripHandler)
router.get('/:id', getTrip)

export default router