/**
 * Minimal in-memory TTL cache used by the Phase 7 travel services.
 * Entries expire lazily (checked on read) and on a size read.
 */

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

export interface Cache<T> {
  get(key: string): T | undefined
  set(key: string, value: T, ttlMs?: number): void
  clear(): void
  readonly size: number
}

export interface MemoryCacheOptions {
  defaultTtlMs: number
  /** Injectable clock for deterministic tests. Defaults to Date.now. */
  now?: () => number
}

export function createMemoryCache<T>(options: MemoryCacheOptions): Cache<T> {
  const now = options.now ?? Date.now
  const store = new Map<string, CacheEntry<T>>()

  return {
    get(key) {
      const entry = store.get(key)
      if (!entry) {
        return undefined
      }
      if (now() >= entry.expiresAt) {
        store.delete(key)
        return undefined
      }
      return entry.value
    },
    set(key, value, ttlMs) {
      const ttl = ttlMs ?? options.defaultTtlMs
      store.set(key, { value, expiresAt: now() + ttl })
    },
    clear() {
      store.clear()
    },
    get size() {
      const current = now()
      for (const [key, entry] of store) {
        if (entry.expiresAt <= current) {
          store.delete(key)
        }
      }
      return store.size
    },
  }
}