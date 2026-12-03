const DURATION_MS = 2400

let current = $state<string | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

/** The message being shown, or null. */
export const toast = {
  get current(): string | null {
    return current
  },
}

/** Show a short message. A new one replaces the old one and restarts the clock. */
export function showToast(message: string): void {
  clearTimeout(timer)
  current = message
  timer = setTimeout(() => {
    current = null
  }, DURATION_MS)
}
