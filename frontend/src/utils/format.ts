/** Formats a number as Indian Rupees, e.g. ₹12,345. */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/** Formats kilometres, e.g. 1250 → "1,250 km". */
export function formatDistanceKm(kilometers: number): string {
  const rounded = Math.round(kilometers)
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rounded)} km`
}