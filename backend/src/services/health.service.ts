import { getDatabaseStatus } from '../config/database.js'
import type { HealthResponse } from '../types/index.js'

/** Returns current backend + database liveness information. */
export function getHealthSnapshot(): HealthResponse {
  const database = getDatabaseStatus()
  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    message: 'TripWise backend is running',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }
}