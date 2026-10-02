import type { Paginated, PaginationMeta, PaginationOptions } from '../types/index.js'

/** Returns a trimmed string query parameter, or undefined when empty. */
export function queryString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim()
  }
  return undefined
}

/** Returns a numeric query parameter, or undefined when missing/not numeric. */
export function queryNumber(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined
  }
  const parsed = Number(value.trim())
  return Number.isFinite(parsed) ? parsed : undefined
}

function parsePositiveInt(
  value: unknown,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN
  if (Number.isInteger(parsed) && parsed >= 1) {
    return Math.min(parsed, max)
  }
  return fallback
}

/** Parses ?page & ?limit with sane defaults and a cap on limit. */
export function parsePagination(rawPage: unknown, rawLimit: unknown): PaginationOptions {
  const page = parsePositiveInt(rawPage, 1)
  const limit = parsePositiveInt(rawLimit, 10, 50)
  return { page, limit }
}

/** Builds a paginated response envelope. */
export function toPaginated<T>(data: T[], total: number, options: PaginationOptions): Paginated<T> {
  const pagination: PaginationMeta = {
    page: options.page,
    limit: options.limit,
    total,
    totalPages: Math.max(Math.ceil(total / options.limit), 0),
  }
  return { data, pagination }
}

/** Escapes regex special characters so user input is used literally. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}