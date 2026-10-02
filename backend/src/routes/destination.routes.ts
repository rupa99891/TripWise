import { Router } from 'express'
import { getDestination, getDestinations } from '../controllers/destination.controller.js'

const router = Router()

router.get('/', getDestinations)
router.get('/:id', getDestination)

export default router