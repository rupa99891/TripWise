import { Router } from 'express'
import { getDistance } from '../controllers/distance.controller.js'

const router = Router()

router.get('/', getDistance)

export default router