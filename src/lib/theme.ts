// ═══════════════════════════════════════════════════════════════════════════
// THEME TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type ThemeMode = 'light' | 'dark' | 'system'

export interface ThemeConfig {
  mode: ThemeMode
  reducedMotion: boolean
}

export const DEFAULT_THEME: ThemeConfig = {
  mode: 'dark',
  reducedMotion: false,
}

export const THEME_MODES: Record<
  ThemeMode,
  {
    icon: string
  }
> = {
  dark: {
    icon: 'moon',
  },
  light: {
    icon: 'sun',
  },
  system: {
    icon: 'monitor',
  },
}

// ═══════════════════════════════════════════════════════════════════════════
// LOCAL STORAGE
// ═══════════════════════════════════════════════════════════════════════════

const THEME_STORAGE_KEY = 'chrysalide-theme'

export function loadTheme(): ThemeConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME
  }

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return {
        mode: parsed.mode || DEFAULT_THEME.mode,
        reducedMotion: parsed.reducedMotion ?? DEFAULT_THEME.reducedMotion,
      }
    }
  } catch {
    // Invalid JSON, return default
  }

  return DEFAULT_THEME
}

export function saveTheme(theme: ThemeConfig): void {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme))
}

// ═══════════════════════════════════════════════════════════════════════════
// SYSTEM PREFERENCE DETECTION
// ═══════════════════════════════════════════════════════════════════════════

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined') {
    return true // Default to dark on server
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function getSystemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
