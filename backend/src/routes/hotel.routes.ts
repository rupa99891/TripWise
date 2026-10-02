import { Router } from 'express'
import { getHotels } from '../controllers/hotel.controller.js'

const router = Router()

router.get('/', getHotels)

export default router