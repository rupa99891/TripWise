import { useCallback, useEffect, useState } from 'react'
import { fetchDestinations } from '../services/api/destinations'
import type { Destination } from '../types/api'
import { errorMessage } from '../utils/error'

export const DESTINATIONS_PAGE_SIZE = 8

export type DiscoverPhase = 'loading' | 'ready' | 'error'

export interface UseDestinationsResult {
  destinations: Destination[]
  phase: DiscoverPhase
  error: string | null
  total: number
  page: number
  totalPages: number
  hasMore: boolean
  isLoadingMore: boolean
  loadMoreError: string | null
  retry: () => void
  loadMore: () => void
}

/**
 * Destination discovery data hook. Mounted per query (callers key the
 * results so each new filter combination starts at page 1), fetches the
 * first page on mount and appends further pages via `loadMore`.
 */
export function useDestinations(
  search: string,
  category: string,
  city: string,
  country: string,
): UseDestinationsResult {
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [phase, setPhase] = useState<DiscoverPhase>('loading')
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  useEffect(() => {
    let cancelled = false

    fetchDestinations({
      search,
      category,
      city,
      country,
      page: 1,
      limit: DESTINATIONS_PAGE_SIZE,
    })
      .then((result) => {
        if (cancelled) return
        setDestinations(result.data)
        setPage(result.pagination.page)
        setTotal(result.pagination.total)
        setTotalPages(result.pagination.totalPages)
        setPhase('ready')
      })
      .catch((fetchError: unknown) => {
        if (cancelled) return
        setError(errorMessage(fetchError))
        setPhase('error')
      })

    return () => {
      cancelled = true
    }
  }, [search, category, city, country, attempt])

  /** Re-fetch page 1 from scratch after an error. */
  const retry = useCallback(() => {
    setPhase('loading')
    setError(null)
    setLoadMoreError(null)
    setDestinations([])
    setPage(1)
    setTotal(0)
    setTotalPages(0)
    setAttempt((current) => current + 1)
  }, [])

  /** Append the next page of results. */
  const loadMore = useCallback(() => {
    if (phase !== 'ready' || isLoadingMore || page >= totalPages) return
    const nextPage = page + 1
    setIsLoadingMore(true)
    setLoadMoreError(null)

    fetchDestinations({
      search,
      category,
      city,
      country,
      page: nextPage,
      limit: DESTINATIONS_PAGE_SIZE,
    })
      .then((result) => {
        setDestinations((current) => {
          const seen = new Set(current.map((destination) => destination._id))
          return [...current, ...result.data.filter((destination) => !seen.has(destination._id))]
        })
        setPage(result.pagination.page)
        setTotal(result.pagination.total)
        setTotalPages(result.pagination.totalPages)
        setIsLoadingMore(false)
      })
      .catch((fetchError: unknown) => {
        setIsLoadingMore(false)
        setLoadMoreError(errorMessage(fetchError))
      })
  }, [phase, isLoadingMore, page, totalPages, search, category, city, country])

  return {
    destinations,
    phase,
    error,
    total,
    page,
    totalPages,
    hasMore: page < totalPages,
    isLoadingMore,
    loadMoreError,
    retry,
    loadMore,
  }
}