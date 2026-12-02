import type { TileProjectState } from '@/data/presets'
import {
  listLocalProjects,
  mergeProjects,
  saveLocalProject,
  type SavedProject,
} from '@/lib/projects'
import {
  isValidOverride,
  loadLocalPriceBook,
  mergeOverrides,
  saveLocalPriceBook,
  type PriceOverrides,
} from '@/lib/priceBook'

export interface TileBackupPayload {
  app: 'tile-planner-pro'
  version: 1
  exportedAt: string
  projects: SavedProject[]
  priceOverrides: PriceOverrides
  currentProject?: TileProjectState
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function isValidProject(p: unknown): p is SavedProject {
  if (!isPlainObject(p)) return false
  if (typeof p.id !== 'string' || !p.id.trim()) return false
  if (typeof p.name !== 'string' || !p.name.trim()) return false
  if (typeof p.updatedAt !== 'number' || !Number.isFinite(p.updatedAt)) return false
  if (!isPlainObject(p.input) || !Array.isArray(p.input.areas)) return false
  if (!isPlainObject(p.summary)) return false
  const s = p.summary
  return (
    typeof s.tiles === 'number' &&
    Number.isFinite(s.tiles) &&
    typeof s.boxes === 'number' &&
    Number.isFinite(s.boxes) &&
    typeof s.areaSqm === 'number' &&
    Number.isFinite(s.areaSqm)
  )
}

export function buildBackupPayload(currentProject?: TileProjectState): TileBackupPayload {
  return {
    app: 'tile-planner-pro',
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: listLocalProjects(),
    priceOverrides: loadLocalPriceBook(),
    currentProject,
  }
}

export function downloadBackupJson(currentProject?: TileProjectState): string {
  const payload = buildBackupPayload(currentProject)
  const json = JSON.stringify(payload, null, 2)
  const filename = `tile-planner-backup-${new Date().toISOString().slice(0, 10)}.json`

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)

  return filename
}

export function parseBackupJson(raw: string): {
  projects: SavedProject[]
  priceOverrides: PriceOverrides
} {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('That file is not valid JSON.')
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Unrecognized backup format.')
  }

  const record = parsed as Partial<TileBackupPayload>
  if (record.app !== 'tile-planner-pro') {
    throw new Error('This file is not a Tile Planner Pro backup.')
  }

  const projects = Array.isArray(record.projects) ? record.projects.filter(isValidProject) : []

  const priceOverrides: PriceOverrides = {}
  if (isPlainObject(record.priceOverrides)) {
    for (const [id, entry] of Object.entries(record.priceOverrides)) {
      if (!isPlainObject(entry)) continue
      if (
        typeof entry.low === 'number' &&
        typeof entry.high === 'number' &&
        isValidOverride(entry.low, entry.high)
      ) {
        priceOverrides[id] = {
          low: entry.low,
          high: entry.high,
          updatedAt:
            typeof entry.updatedAt === 'number' && Number.isFinite(entry.updatedAt)
              ? entry.updatedAt
              : Date.now(),
        }
      }
    }
  }

  return { projects, priceOverrides }
}

export function restoreBackupPayload(raw: string): {
  importedProjects: number
  importedPrices: number
  projects: SavedProject[]
} {
  const { projects, priceOverrides } = parseBackupJson(raw)
  const mergedProjects = mergeProjects(listLocalProjects(), projects)
  for (const project of mergedProjects) {
    saveLocalProject(project)
  }

  const mergedPrices = mergeOverrides(loadLocalPriceBook(), priceOverrides)
  saveLocalPriceBook(mergedPrices)

  return {
    importedProjects: projects.length,
    importedPrices: Object.keys(priceOverrides).length,
    projects: mergedProjects,
  }
}
