import { Router } from 'express'
import attractionRoutes from './attraction.routes.js'
import budgetRoutes from './budget.routes.js'
import destinationRoutes from './destination.routes.js'
import distanceRoutes from './distance.routes.js'
import healthRoutes from './health.routes.js'
import hotelRoutes from './hotel.routes.js'
import itineraryRoutes from './itinerary.routes.js'
import locationRoutes from './location.routes.js'
import optimizerRoutes from './optimizer.routes.js'
import restaurantRoutes from './restaurant.routes.js'
import tripRoutes from './trip.routes.js'
import weatherRoutes from './weather.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/destinations', destinationRoutes)
router.use('/hotels', hotelRoutes)
router.use('/restaurants', restaurantRoutes)
router.use('/attractions', attractionRoutes)
router.use('/trips', tripRoutes)
router.use('/budget', budgetRoutes)
router.use('/optimizer', optimizerRoutes)
router.use('/itinerary', itineraryRoutes)
router.use('/weather', weatherRoutes)
router.use('/location', locationRoutes)
router.use('/distance', distanceRoutes)

export default router