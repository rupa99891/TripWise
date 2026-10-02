import type { Request, Response } from 'express'
import { createWeatherService } from '../services/travel/weather.service.js'
import type { WeatherReport } from '../services/travel/types.js'
import { queryNumber, queryString } from '../utils/query.js'

const weatherService = createWeatherService()

export async function getWeather(
  req: Request,
  res: Response<WeatherReport>,
): Promise<void> {
  const report = await weatherService.getWeather({
    destination: queryString(req.query.destination),
    name: queryString(req.query.name),
    latitude: queryNumber(req.query.latitude),
    longitude: queryNumber(req.query.longitude),
    days: queryNumber(req.query.days),
  })
  res.status(200).json(report)
}