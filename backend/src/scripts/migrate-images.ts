#!/usr/bin/env tsx
/**
 * Idempotent image migration script (REPORT-ONLY in intent; safe to review).
 * Updates ONLY image fields on existing MongoDB records. Does NOT delete data,
 * does NOT modify trips, optimizer/budget/itinerary fields.
 */

import { pathToFileURL } from 'node:url'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { AttractionModel, DestinationModel, HotelModel, RestaurantModel } from '../models/index.js'
import { destinationGroups } from '../seed/seed-data.js'
import { logger } from '../utils/logger.js'

const DEST_NAME_TO_ID = new Map<string, string>()

async function getDestinationMap() {
  const dests = await DestinationModel.find({}, { _id: 1, name: 1 }).lean()
  for (const d of dests) {
    DEST_NAME_TO_ID.set(d.name, d._id.toString())
  }
}

async function migrateDestinations() {
  let updated = 0
  for (const g of destinationGroups) {
    const r = await DestinationModel.updateOne({ name: g.destination.name }, { $set: { image: g.destination.image } })
    if (r.modifiedCount > 0) updated++
  }
  return updated
}

async function migrateHotels() {
  let updated = 0
  for (const g of destinationGroups) {
    const destId = DEST_NAME_TO_ID.get(g.destination.name)
    if (!destId) continue
    for (const h of g.hotels) {
      const r = await HotelModel.updateOne({ destination: destId, name: h.name }, { $set: { image: h.image } })
      if (r.modifiedCount > 0) updated++
    }
  }
  return updated
}

async function migrateRestaurants() {
  let updated = 0
  for (const g of destinationGroups) {
    const destId = DEST_NAME_TO_ID.get(g.destination.name)
    if (!destId) continue
    for (const rest of g.restaurants) {
      const r = await RestaurantModel.updateOne({ destination: destId, name: rest.name }, { $set: { image: rest.image } })
      if (r.modifiedCount > 0) updated++
    }
  }
  return updated
}

async function migrateAttractions() {
  let updated = 0
  for (const g of destinationGroups) {
    const destId = DEST_NAME_TO_ID.get(g.destination.name)
    if (!destId) continue
    for (const a of g.attractions) {
      const r = await AttractionModel.updateOne({ destination: destId, name: a.name }, { $set: { image: a.image } })
      if (r.modifiedCount > 0) updated++
    }
  }
  return updated
}

export async function migrateImages() {
  await connectDatabase()
  try {
    await getDestinationMap()
    const dest = await migrateDestinations()
    const hotels = await migrateHotels()
    const restaurants = await migrateRestaurants()
    const attractions = await migrateAttractions()
    logger.info(`Image migration complete (updated): dest=${dest}, hotels=${hotels}, restaurants=${restaurants}, attractions=${attractions}`)
  } finally {
    await disconnectDatabase()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrateImages().catch((e) => {
    logger.error('Image migration failed', e)
    process.exit(1)
  })
}
