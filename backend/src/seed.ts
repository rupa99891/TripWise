import type { Types } from 'mongoose'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import {
  AttractionModel,
  DestinationModel,
  HotelModel,
  RestaurantModel,
  TripModel,
} from './models/index.js'
import { destinationGroups } from './seed/seed-data.js'
import { logger } from './utils/logger.js'

/**
 * Seeds the database with realistic Indian destinations and their hotels,
 * restaurants and attractions. Idempotent: re-running clears and rebuilds
 * the same data, so it never creates duplicate records.
 */
async function runSeed(): Promise<void> {
  await connectDatabase()

  try {
    logger.info('Clearing existing data…')
    await Promise.all([
      TripModel.deleteMany({}),
      AttractionModel.deleteMany({}),
      RestaurantModel.deleteMany({}),
      HotelModel.deleteMany({}),
      DestinationModel.deleteMany({}),
    ])

    let hotelCount = 0
    let restaurantCount = 0
    let attractionCount = 0

    for (const group of destinationGroups) {
      const [destination] = await DestinationModel.insertMany([group.destination])
      const destinationId = destination._id as Types.ObjectId

      if (group.hotels.length > 0) {
        await HotelModel.insertMany(
          group.hotels.map((hotel) => ({ ...hotel, destination: destinationId })),
        )
        hotelCount += group.hotels.length
      }

      if (group.restaurants.length > 0) {
        await RestaurantModel.insertMany(
          group.restaurants.map((restaurant) => ({ ...restaurant, destination: destinationId })),
        )
        restaurantCount += group.restaurants.length
      }

      if (group.attractions.length > 0) {
        await AttractionModel.insertMany(
          group.attractions.map((attraction) => ({ ...attraction, destination: destinationId })),
        )
        attractionCount += group.attractions.length
      }

      logger.info(`Seeded "${group.destination.name}"`)
    }

    logger.info(
      `Seed complete: ${destinationGroups.length} destinations, ${hotelCount} hotels, ` +
        `${restaurantCount} restaurants, ${attractionCount} attractions`,
    )
  } finally {
    await disconnectDatabase()
  }
}

runSeed()
  .then(() => {
    logger.info('Seed finished')
    process.exit(0)
  })
  .catch((error: unknown) => {
    logger.error('Seed failed', error)
    process.exit(1)
  })