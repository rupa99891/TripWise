import type { Request, Response } from 'express'
import type { Attraction } from '../models/index.js'
import { listAttractions } from '../services/attraction.service.js'
import type { Paginated } from '../types/index.js'
import { parsePagination, queryString } from '../utils/query.js'

export async function getAttractions(req: Request, res: Response<Paginated<Attraction>>): Promise<void> {
  const pagination = parsePagination(req.query.page, req.query.limit)

  const result = await listAttractions({
    ...pagination,
    destination: queryString(req.query.destination),
  })

  res.status(200).json(result)
}