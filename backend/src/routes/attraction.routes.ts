import { Router } from 'express'
import { getAttractions } from '../controllers/attraction.controller.js'

const router = Router()

router.get('/', getAttractions)

export default router