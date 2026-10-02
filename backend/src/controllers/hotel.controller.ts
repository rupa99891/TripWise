import type { Request, Response } from 'express'
import type { Hotel } from '../models/index.js'
import { listHotels } from '../services/hotel.service.js'
import type { Paginated } from '../types/index.js'
import { parsePagination, queryString } from '../utils/query.js'

export async function getHotels(req: Request, res: Response<Paginated<Hotel>>): Promise<void> {
  const pagination = parsePagination(req.query.page, req.query.limit)

  const result = await listHotels({
    ...pagination,
    destination: queryString(req.query.destination),
  })

  res.status(200).json(result)
}