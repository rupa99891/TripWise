import cors from 'cors'
import express from 'express'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error.middleware.js'
import { notFoundHandler } from './middleware/notFound.middleware.js'
import apiRoutes from './routes/index.js'
import { logger } from './utils/logger.js'

const app = express()

app.use(
  cors({
    origin: env.corsOrigin,
  }),
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api', apiRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

async function startServer(): Promise<void> {
  try {
    await connectDatabase()
  } catch (error) {
    logger.error('MongoDB connection failed. Starting without database access.', error)
  }

  app.listen(env.port, () => {
    logger.info(`TripWise backend listening on http://localhost:${env.port}`)
  })
}

async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received, shutting down`)
  await disconnectDatabase()
  process.exit(0)
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))

void startServer()