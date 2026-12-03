import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { showToast, toast } from './toast.svelte'

describe('toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it('affiche le message puis le retire après 2400 ms', () => {
    showToast('ok')
    expect(toast.current).toBe('ok')
    vi.advanceTimersByTime(2399)
    expect(toast.current).toBe('ok')
    vi.advanceTimersByTime(1)
    expect(toast.current).toBeNull()
  })

  it('le second message remplace le premier et repart à 2400 ms', () => {
    showToast('un')
    vi.advanceTimersByTime(2000)
    showToast('deux')
    expect(toast.current).toBe('deux')
    vi.advanceTimersByTime(2000)
    expect(toast.current).toBe('deux')
    vi.advanceTimersByTime(400)
    expect(toast.current).toBeNull()
  })
})
