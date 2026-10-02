import type { Request, Response } from 'express'

/** Fallback handler for unknown routes. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: 'Endpoint not found', path: req.originalUrl })
}