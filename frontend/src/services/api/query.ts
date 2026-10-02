/** Builds a query string from defined (non-empty) values. */
export function queryString<T extends object>(params: T): string {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string | number] =>
      entry[1] !== undefined && entry[1] !== '',
  )
  if (entries.length === 0) return ''
  const search = new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))
  return `?${search.toString()}`
}