import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Area, MaterialSettings, ProjectResult, TileSpec, UnitSystem } from '@/engine'
import type { SceneRoom } from '@/render'
import { buildScenes } from '@/lib/scenes'
import { useAuth } from '@/auth/AuthContext'
import {
  loadCloudPriceBook,
  loadLocalPriceBook,
  mergeOverrides,
  saveCloudPriceBook,
  saveLocalPriceBook,
  sameOverrides,
  type PriceOverrides,
} from '@/lib/priceBook'
import { PRICE_BOOK } from '@/data/prices'
import { defaultProject, presetFor, projectResult, type TileProjectState } from '@/data/presets'

/**
 * The job on screen.
 *
 * One project holds every area and every tile, and everything else is worked
 * out from it. The device copy is written straight away so the work is never
 * lost; the cloud copy follows when the account is there.
 */

export interface ProjectContextValue {
  project: TileProjectState
  /** The engine's answer, worked out from the project. */
  result: ProjectResult
  /** The drawings, worked out from the same project. */
  scenes: SceneRoom[]
  /** The prices the user has changed, keyed by the price book id. */
  priceOverrides: PriceOverrides
  /** How many prices the user has changed. */
  overrideCount: number

  update: (patch: Partial<TileProjectState>) => void
  updateArea: (id: string, patch: Partial<Area>) => void
  addArea: (area: Area) => void
  removeArea: (id: string) => void
  updateTile: (id: string, patch: Partial<TileSpec>) => void
  addTile: (tile: TileSpec) => void
  removeTile: (id: string) => void
  setUnits: (units: UnitSystem) => void
  setMaterials: (patch: Partial<MaterialSettings>) => void
  /** Start again from one of the examples. */
  applyPreset: (id: string) => void
  /** Put a saved project back on screen. */
  loadProject: (state: TileProjectState) => void

  /** Put a price of your own in, or take it back out. */
  setPriceOverride: (id: string, low: number, high: number) => void
  clearPriceOverride: (id: string) => void
  resetAllOverrides: () => void
  /** The price to use for a price book entry: yours if you set one. */
  priceFor: (id: string) => { low: number; high: number }
  /** Force an immediate two-way price book sync with the cloud. */
  syncBookNow: () => Promise<void>
  /** Reload price overrides after restoring a local JSON backup. */
  reloadPriceBookFromStorage: () => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

const STORAGE_KEY = 'tpp.project.v1'

function loadStored(): TileProjectState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as TileProjectState
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.areas)) return null
    // A project saved by an older version still boots, with the new fields
    // filled in.
    const defaults = defaultProject()
    return {
      ...defaults,
      ...parsed,
      materials: { ...defaults.materials, ...parsed.materials },
      tiles: parsed.tiles?.length ? parsed.tiles : defaults.tiles,
      areas: parsed.areas,
    }
  } catch {
    return null
  }
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [project, setProject] = useState<TileProjectState>(() => loadStored() ?? defaultProject())
  const [priceOverrides, setPriceOverrides] = useState<PriceOverrides>(() =>
    loadLocalPriceBook(),
  )

  const { user, entitlement } = useAuth()
  const uid = user?.uid ?? null
  const syncEnabled = uid !== null && entitlement.syncAllowed

  // The overrides live in a ref as well, so a change made a second after
  // another one does not read a stale copy of the book.
  const overridesRef = useRef(priceOverrides)
  const cloudTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
    } catch {
      // Storage can be unavailable in private mode, which is not fatal.
    }
  }, [project])

  const update = useCallback((patch: Partial<TileProjectState>) => {
    setProject((prev) => ({ ...prev, ...patch }))
  }, [])

  const updateArea = useCallback((id: string, patch: Partial<Area>) => {
    setProject((prev) => ({
      ...prev,
      areas: prev.areas.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }))
  }, [])

  const addArea = useCallback((area: Area) => {
    setProject((prev) => ({ ...prev, areas: [...prev.areas, area] }))
  }, [])

  const removeArea = useCallback((id: string) => {
    setProject((prev) => ({ ...prev, areas: prev.areas.filter((a) => a.id !== id) }))
  }, [])

  const updateTile = useCallback((id: string, patch: Partial<TileSpec>) => {
    setProject((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }))
  }, [])

  const addTile = useCallback((tile: TileSpec) => {
    setProject((prev) => ({ ...prev, tiles: [...prev.tiles, tile] }))
  }, [])

  const removeTile = useCallback((id: string) => {
    setProject((prev) => ({ ...prev, tiles: prev.tiles.filter((t) => t.id !== id) }))
  }, [])

  const setUnits = useCallback((units: UnitSystem) => {
    setProject((prev) => ({ ...prev, units }))
  }, [])

  const setMaterials = useCallback((patch: Partial<MaterialSettings>) => {
    setProject((prev) => ({ ...prev, materials: { ...prev.materials, ...patch } }))
  }, [])

  const applyPreset = useCallback((id: string) => {
    setProject(presetFor(id).build())
  }, [])

  const loadProject = useCallback((state: TileProjectState) => {
    setProject(state)
  }, [])

  /**
   * Push the book to the cloud, but not on every keystroke.
   *
   * The device copy is written straight away. The cloud copy follows a moment
   * later, once the user stops typing.
   */
  const scheduleCloudSave = useCallback(
    (prices: PriceOverrides) => {
      if (!uid || !syncEnabled) return
      if (cloudTimer.current !== null) window.clearTimeout(cloudTimer.current)
      cloudTimer.current = window.setTimeout(() => {
        void saveCloudPriceBook(uid, prices).catch(() => {
          // The device copy is safe. The cloud copy is pushed again the next
          // time a price changes or the app is opened.
        })
      }, 1200)
    },
    [uid, syncEnabled],
  )

  const applyOverrides = useCallback(
    (next: PriceOverrides) => {
      overridesRef.current = next
      setPriceOverrides(next)
      saveLocalPriceBook(next)
      scheduleCloudSave(next)
    },
    [scheduleCloudSave],
  )

  const setPriceOverride = useCallback(
    (id: string, low: number, high: number) => {
      if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high < low) return
      applyOverrides({
        ...overridesRef.current,
        [id]: { low, high, updatedAt: Date.now() },
      })
    },
    [applyOverrides],
  )

  const clearPriceOverride = useCallback(
    (id: string) => {
      const next = { ...overridesRef.current }
      delete next[id]
      applyOverrides(next)
    },
    [applyOverrides],
  )

  const resetAllOverrides = useCallback(() => {
    applyOverrides({})
  }, [applyOverrides])

  const reloadPriceBookFromStorage = useCallback(() => {
    const local = loadLocalPriceBook()
    overridesRef.current = local
    setPriceOverrides(local)
  }, [])

  const syncBookNow = useCallback(async () => {
    if (!uid || !syncEnabled) return
    const cloud = await loadCloudPriceBook(uid)
    const local = loadLocalPriceBook()
    const merged = mergeOverrides(local, cloud)
    overridesRef.current = merged
    setPriceOverrides(merged)
    saveLocalPriceBook(merged)
    if (!sameOverrides(cloud, merged)) {
      await saveCloudPriceBook(uid, merged)
    }
  }, [uid, syncEnabled])

  // Pull the cloud copy in when the account changes, and merge it with the
  // device copy so a price changed on either one survives.
  useEffect(() => {
    if (!uid || !syncEnabled) return
    let cancelled = false
    loadCloudPriceBook(uid)
      .then((cloud) => {
        if (cancelled) return
        const local = loadLocalPriceBook()
        const merged = mergeOverrides(local, cloud)
        overridesRef.current = merged
        setPriceOverrides(merged)
        saveLocalPriceBook(merged)
        if (!sameOverrides(cloud, merged)) scheduleCloudSave(merged)
      })
      .catch(() => {
        // The device copy still works.
      })
    return () => {
      cancelled = true
    }
  }, [uid, syncEnabled, scheduleCloudSave])

  // A price book that is not being used must not be written to the cloud
  // when the account changes.
  useEffect(() => {
    return () => {
      if (cloudTimer.current !== null) window.clearTimeout(cloudTimer.current)
    }
  }, [])

  /** The price to use: the user's own if they set one, the guide's otherwise. */
  const priceFor = useCallback(
    (id: string): { low: number; high: number } => {
      const override = priceOverrides[id]
      if (override) return { low: override.low, high: override.high }
      const entry = PRICE_BOOK.find((p) => p.id === id)
      if (!entry) return { low: 0, high: 0 }
      return { low: entry.low, high: entry.high }
    },
    [priceOverrides],
  )

  const tilePrices = useMemo(() => {
    const prices: Record<string, { low: number; high: number }> = {}
    for (const entry of PRICE_BOOK) prices[entry.id] = priceFor(entry.id)
    return prices
  }, [priceFor])

  const result = useMemo(() => projectResult(project, tilePrices), [project, tilePrices])

  const scenes = useMemo(
    () => buildScenes(result, project.areas, project.tiles),
    [result, project.areas, project.tiles],
  )

  const value: ProjectContextValue = {
    project,
    result,
    scenes,
    priceOverrides,
    overrideCount: Object.keys(priceOverrides).length,
    update,
    updateArea,
    addArea,
    removeArea,
    updateTile,
    addTile,
    removeTile,
    setUnits,
    setMaterials,
    applyPreset,
    loadProject,
    setPriceOverride,
    clearPriceOverride,
    resetAllOverrides,
    priceFor,
    syncBookNow,
    reloadPriceBookFromStorage,
  }

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
}

export function useProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext)
  if (!ctx) throw new Error('useProject must be used inside ProjectProvider')
  return ctx
}
