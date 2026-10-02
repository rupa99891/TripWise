/** Converts any thrown value into a readable error message. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'An unexpected error occurred.'
}