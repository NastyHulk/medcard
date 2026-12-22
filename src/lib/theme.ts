import type { ThemePreference } from '../types/medcard.ts'

const STORAGE_KEY = 'color-scheme'

function getMeta(): HTMLMetaElement | null {
  return document.querySelector('meta[name="color-scheme"]')
}

export function getSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function readStoredTheme(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // ignore storage access errors
  }
  return 'system'
}

export function applyThemePreference(pref: ThemePreference): void {
  const meta = getMeta()
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref
  }

  // Keep browser address bar theme-color aligned
  const themeColorMeta = document.querySelector('meta[name="theme-color"]')
  if (themeColorMeta) {
    const resolved = pref === 'system' ? getSystemScheme() : pref
    themeColorMeta.setAttribute('content', resolved === 'dark' ? '#0A1117' : '#0F766E')
  }

  try {
    if (pref === 'system') {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, pref)
    }
  } catch {
    // ignore storage access errors
  }
}

/**
 * Two-state quick toggle per Modern Web Guidance:
 * - Target = opposite of currently rendered scheme.
 * - If target differs from system preference, persist literally.
 * - If target matches system preference, clear stored override so it follows system again.
 */
export function toggleQuickTheme(): ThemePreference {
  const system = getSystemScheme()
  const stored = readStoredTheme()
  const rendered = stored === 'system' ? system : stored
  const target: 'light' | 'dark' = rendered === 'dark' ? 'light' : 'dark'
  const nextPref: ThemePreference = target === system ? 'system' : target
  applyThemePreference(nextPref)
  return nextPref
}

export function subscribeSystemTheme(onChange: (scheme: 'light' | 'dark') => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = (e: MediaQueryListEvent) => onChange(e.matches ? 'dark' : 'light')
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}

export function subscribeStorageTheme(onChange: (pref: ThemePreference) => void): () => void {
  const handler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      const next = readStoredTheme()
      const meta = getMeta()
      if (meta) meta.content = next === 'system' ? 'light dark' : next
      onChange(next)
    }
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}
