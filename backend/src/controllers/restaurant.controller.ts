import type { Request, Response } from 'express'
import type { Restaurant } from '../models/index.js'
import { listRestaurants } from '../services/restaurant.service.js'
import type { Paginated } from '../types/index.js'
import { parsePagination, queryString } from '../utils/query.js'

export async function getRestaurants(req: Request, res: Response<Paginated<Restaurant>>): Promise<void> {
  const pagination = parsePagination(req.query.page, req.query.limit)

  const result = await listRestaurants({
    ...pagination,
    destination: queryString(req.query.destination),
  })

  res.status(200).json(result)
}