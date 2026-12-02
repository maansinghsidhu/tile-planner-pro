import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'
export type DefaultWastePct = 5 | 10 | 15

export interface PreferencesContextValue {
  theme: ThemeMode
  resolvedTheme: 'light' | 'dark'
  setTheme: (theme: ThemeMode) => void
  hapticsEnabled: boolean
  setHapticsEnabled: (enabled: boolean) => void
  defaultWastePct: DefaultWastePct
  setDefaultWastePct: (pct: DefaultWastePct) => void
  lastSyncedAt: number | null
  recordSynced: (timestamp?: number) => void
  resetPreferences: () => void
}

const THEME_KEY = 'tpp.theme.v1'
const HAPTICS_KEY = 'tpp.haptics.v1'
const WASTE_KEY = 'tpp.defaultWastePct.v1'
const LAST_SYNC_KEY = 'tpp.lastSyncedAt.v1'

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

function readTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw
  } catch {
    /* ignore */
  }
  return 'light'
}

function readHaptics(): boolean {
  try {
    return localStorage.getItem(HAPTICS_KEY) !== 'false'
  } catch {
    return true
  }
}

function readDefaultWastePct(): DefaultWastePct {
  try {
    const raw = Number(localStorage.getItem(WASTE_KEY))
    if (raw === 5 || raw === 10 || raw === 15) return raw
  } catch {
    /* ignore */
  }
  return 10
}

function readLastSync(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  } catch {
    return null
  }
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readTheme())
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() => getSystemTheme())
  const [hapticsEnabled, setHapticsState] = useState<boolean>(() => readHaptics())
  const [defaultWastePct, setDefaultWasteState] = useState<DefaultWastePct>(() =>
    readDefaultWastePct(),
  )
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => readLastSync())

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light')
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const resolvedTheme: 'light' | 'dark' = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(resolvedTheme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#0b111c' : '#edf2f7')
    }
  }, [resolvedTheme])

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const setHapticsEnabled = useCallback((enabled: boolean) => {
    setHapticsState(enabled)
    try {
      localStorage.setItem(HAPTICS_KEY, String(enabled))
    } catch {
      /* ignore */
    }
  }, [])

  const setDefaultWastePct = useCallback((pct: DefaultWastePct) => {
    setDefaultWasteState(pct)
    try {
      localStorage.setItem(WASTE_KEY, String(pct))
    } catch {
      /* ignore */
    }
  }, [])

  const recordSynced = useCallback((timestamp = Date.now()) => {
    setLastSyncedAt(timestamp)
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(timestamp))
    } catch {
      /* ignore */
    }
  }, [])

  const resetPreferences = useCallback(() => {
    setThemeState('light')
    setHapticsState(true)
    setDefaultWasteState(10)
    try {
      localStorage.removeItem(THEME_KEY)
      localStorage.removeItem(HAPTICS_KEY)
      localStorage.removeItem(WASTE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      hapticsEnabled,
      setHapticsEnabled,
      defaultWastePct,
      setDefaultWastePct,
      lastSyncedAt,
      recordSynced,
      resetPreferences,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      hapticsEnabled,
      setHapticsEnabled,
      defaultWastePct,
      setDefaultWastePct,
      lastSyncedAt,
      recordSynced,
      resetPreferences,
    ],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider')
  return ctx
}
