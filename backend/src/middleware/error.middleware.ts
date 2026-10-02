import type { NextFunction, Request, Response } from 'express'
import mongoose from 'mongoose'
import { HttpError } from '../utils/http-error.js'

interface JsonParseError extends SyntaxError {
  status?: number
  type?: string
}

function isJsonParseError(err: unknown): err is JsonParseError {
  return err instanceof SyntaxError && (err as JsonParseError).status === 400
}

/**
 * Central error handler. Maps known error types to appropriate HTTP status
 * codes without exposing sensitive database details to clients.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: `Invalid value for "${err.path}"` })
    return
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(
      Object.entries(err.errors).map(([field, error]) => [field, error.message]),
    )
    res.status(400).json({ error: 'Validation failed', details })
    return
  }

  if (isJsonParseError(err)) {
    res.status(400).json({ error: 'Malformed JSON in request body' })
    return
  }

  console.error('[tripwise] Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
}