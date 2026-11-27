import { calculate, type Area, type MaterialSettings, type TileSpec, type UnitSystem } from '@/engine'
import { tileFromPreset, TILE_PRESETS } from '@/engine/tiles'
import { priceIdForMaterial } from './prices'

/**
 * Where the app starts.
 *
 * Every one of these is a real job somebody has to do, so the app opens on
 * something worth looking at rather than on an empty form.
 */

export interface TileProjectState {
  areas: Area[]
  tiles: TileSpec[]
  materials: MaterialSettings
  units: UnitSystem
}

/**
 * Give a tile the price that goes with its material and its size.
 *
 * The engine knows nothing about prices, so the tile carries the name of the
 * price that goes with it and the app looks the number up.
 */
export function withPriceId(tile: TileSpec): TileSpec {
  if (tile.priceId) return tile
  return { ...tile, priceId: priceIdForMaterial(tile.material, tile.lengthMm) }
}

/** The tiles the app starts with. */
export function defaultTiles(): TileSpec[] {
  const marble = withPriceId(
    tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-12x24')!),
  )
  const subway = withPriceId(tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-3x6')!))
  subway.id = 'tile-subway'
  subway.designId = 'subway'
  subway.groutWidthMm = 1.5875
  return [marble, subway]
}

/** The job the app opens on: a bathroom floor and the wall behind the bath. */
export function defaultProject(): TileProjectState {
  const [marble, subway] = defaultTiles()
  return {
    units: 'metric',
    tiles: [marble, subway],
    materials: {
      trowel: '1/2x1/2',
      underlayment: 'cement-board',
      waterproof: false,
      edgeTrim: false,
    },
    areas: [
      {
        id: 'area-floor',
        name: 'Floor',
        kind: 'floor',
        lengthMm: 2400,
        widthMm: 1800,
        tileId: marble.id,
        patternId: 'herringbone',
        origin: 'center',
        phaseMm: 0,
        wastePct: 10,
        cutouts: [],
        enabled: true,
      },
      {
        id: 'area-wall',
        name: 'Wall behind the bath',
        kind: 'wall',
        lengthMm: 2400,
        widthMm: 2400,
        heightMm: 2400,
        side: 'north',
        tileId: subway.id,
        patternId: 'stack',
        origin: 'corner',
        phaseMm: 0,
        wastePct: 10,
        cutouts: [],
        enabled: true,
      },
    ],
  }
}

/**
 * The starting points.
 *
 * Each one is a shape of job with the numbers a tiler would recognise.
 */
export interface ProjectPreset {
  id: string
  label: string
  blurb: string
  build: () => TileProjectState
}

export const PROJECT_PRESETS: ProjectPreset[] = [
  {
    id: 'bathroom',
    label: 'Bathroom',
    blurb: 'A small floor and the wall behind the bath.',
    build: defaultProject,
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    blurb: 'A bigger floor, laid in a grid with a plain tile.',
    build: () => {
      const project = defaultProject()
      const tile = withPriceId(tileFromPreset(TILE_PRESETS.find((p) => p.id === 'square-12')!))
      tile.designId = 'stone'
      project.tiles = [tile]
      project.areas = [
        {
          id: 'area-floor',
          name: 'Kitchen floor',
          kind: 'floor',
          lengthMm: 4200,
          widthMm: 3600,
          tileId: tile.id,
          patternId: 'stack',
          origin: 'corner',
          phaseMm: 0,
          wastePct: 10,
          cutouts: [],
          enabled: true,
        },
      ]
      return project
    },
  },
  {
    id: 'hall',
    label: 'Hall',
    blurb: 'A narrow floor, which is where a big tile hurts.',
    build: () => {
      const project = defaultProject()
      const tile = withPriceId(tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-8x48')!))
      tile.designId = 'wood'
      project.tiles = [tile]
      project.areas = [
        {
          id: 'area-floor',
          name: 'Hall floor',
          kind: 'floor',
          lengthMm: 6000,
          widthMm: 1200,
          tileId: tile.id,
          patternId: 'stack',
          origin: 'center',
          phaseMm: 0,
          wastePct: 10,
          cutouts: [],
          enabled: true,
        },
      ]
      return project
    },
  },
  {
    id: 'shower',
    label: 'Shower',
    blurb: 'A wet room, with waterproofing and a mosaic.',
    build: () => {
      const project = defaultProject()
      const mosaic = withPriceId(tileFromPreset(TILE_PRESETS.find((p) => p.id === 'mosaic-4')!))
      mosaic.designId = 'mosaic'
      project.tiles = [mosaic]
      project.materials = { ...project.materials, waterproof: true, underlayment: 'membrane' }
      project.areas = [
        {
          id: 'area-floor',
          name: 'Shower floor',
          kind: 'shower',
          lengthMm: 1200,
          widthMm: 1200,
          tileId: mosaic.id,
          patternId: 'stack',
          origin: 'corner',
          phaseMm: 0,
          wastePct: 10,
          cutouts: [],
          enabled: true,
        },
      ]
      return project
    },
  },
]

/** The starting point with this id. */
export function presetFor(id: string): ProjectPreset {
  return PROJECT_PRESETS.find((p) => p.id === id) ?? PROJECT_PRESETS[0]
}

/**
 * The cost of a job, from the engine, so a screen does not have to know how.
 */
export function projectResult(
  project: TileProjectState,
  tilePrices?: Record<string, { low: number; high: number }>,
) {
  return calculate(
    { areas: project.areas, tiles: project.tiles, materials: project.materials },
    { tilePrices },
  )
}
