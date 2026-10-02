import mongoose from 'mongoose'
import { env } from './env.js'
import { logger } from '../utils/logger.js'

/** Hide credentials from connection-string display. */
function describeUri(uri: string): string {
  return uri.replace(
    /\/\/([^:/@\s]+):([^@\s]*)@/,
    '//***:***@',
  )
}

/**
 * Establishes the MongoDB connection. Logs success/failure clearly and
 * never throws a confusing connection error by itself — callers decide
 * how to react (e.g. continue serving with a degraded health status).
 */
export async function connectDatabase(): Promise<void> {
  mongoose.connection.on('error', (error) => {
    logger.error(`MongoDB connection error: ${error.message}`)
  })
  mongoose.connection.on('disconnected', () => {
    logger.info('MongoDB connection closed')
  })

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 5000,
  })

  logger.info(`MongoDB connected: ${describeUri(env.mongodbUri)}`)
}

/** Reports whether the database is currently reachable. */
export function getDatabaseStatus(): 'connected' | 'disconnected' {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
}

/** Gracefully closes the database connection. */
export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}