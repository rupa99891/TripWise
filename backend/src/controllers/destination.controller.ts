import type { Request, Response } from 'express'
import type { Destination } from '../models/index.js'
import { getDestinationById, listDestinations } from '../services/destination.service.js'
import type { Paginated } from '../types/index.js'
import { parsePagination, queryString } from '../utils/query.js'

export async function getDestinations(req: Request, res: Response<Paginated<Destination>>): Promise<void> {
  const pagination = parsePagination(req.query.page, req.query.limit)

  const result = await listDestinations({
    ...pagination,
    search: queryString(req.query.search),
    category: queryString(req.query.category),
    city: queryString(req.query.city),
    country: queryString(req.query.country),
  })

  res.status(200).json(result)
}

export async function getDestination(
  req: Request<{ id: string }>,
  res: Response<Destination>,
): Promise<void> {
  const destination = await getDestinationById(req.params.id)
  res.status(200).json(destination)
}