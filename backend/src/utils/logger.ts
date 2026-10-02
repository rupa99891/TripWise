const PREFIX = '[tripwise]'

export const logger = {
  info(message: string): void {
    console.log(`${PREFIX} ${message}`)
  },
  error(message: string, error?: unknown): void {
    console.error(`${PREFIX} ${message}`, error ?? '')
  },
}