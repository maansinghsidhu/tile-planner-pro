import { describe, expect, it } from 'vitest'
import { adviseArea, adviseProject } from './advisor'
import { calculateArea } from './engine'
import { tileFromPreset, TILE_PRESETS } from './tiles'
import type { Area, MaterialSettings, TileSpec } from './types'

const materials: MaterialSettings = {
  trowel: '1/2x1/2',
  underlayment: 'cement-board',
  waterproof: false,
  edgeTrim: false,
}

const twelveByTwelve = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'square-12')!)
const twentyFour = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'square-24')!)
const twelveByTwentyFour = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-12x24')!)
const sixBySix = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'square-6')!)

function area(over: Partial<Area> = {}): Area {
  return {
    id: 'a1',
    name: 'Room',
    kind: 'floor',
    lengthMm: 2400,
    widthMm: 1800,
    tileId: twelveByTwelve.id,
    patternId: 'stack',
    origin: 'corner',
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
    ...over,
  }
}

function advice(a: Area, tile: TileSpec, mats: MaterialSettings = materials) {
  const result = calculateArea(a, tile, mats)
  return adviseArea(a, tile, result, mats)
}

describe('the advice on one area', () => {
  it('warns about a big tile in a small room', () => {
    // A twenty four inch tile in a room three foot across. Every row is cut
    // on both sides.
    const warnings = advice(area({ lengthMm: 900, widthMm: 900 }), twentyFour)
    expect(warnings.some((w) => w.code === 'large_tile_small_room')).toBe(true)
  })

  it('says nothing about a small tile in a big room', () => {
    const warnings = advice(area({ lengthMm: 6000, widthMm: 5000 }), sixBySix)
    expect(warnings.some((w) => w.code === 'large_tile_small_room')).toBe(false)
  })

  it('warns that a herringbone needs the right shape of tile', () => {
    const warnings = advice(area({ patternId: 'herringbone' }), twelveByTwelve)
    expect(warnings.some((w) => w.code === 'herringbone_needs_ratio')).toBe(true)
  })

  it('says nothing when the herringbone has the right shape of tile', () => {
    const warnings = advice(area({ patternId: 'herringbone' }), twelveByTwentyFour)
    expect(warnings.some((w) => w.code === 'herringbone_needs_ratio')).toBe(false)
  })

  it('says a shower needs waterproofing', () => {
    const warnings = advice(
      area({ kind: 'shower' }),
      twelveByTwelve,
      { ...materials, waterproof: false },
    )
    expect(warnings.some((w) => w.code === 'no_waterproofing')).toBe(true)
  })

  it('says a shower needs a backer board', () => {
    const warnings = advice(
      area({ kind: 'shower' }),
      twelveByTwelve,
      { ...materials, underlayment: 'none' },
    )
    expect(warnings.some((w) => w.code === 'no_backer_board')).toBe(true)
  })

  it('warns about a slippery finish in a wet room', () => {
    const glossy = { ...twelveByTwelve, finish: 'polished' as const }
    const warnings = advice(area({ kind: 'shower' }), glossy)
    expect(warnings.some((w) => w.code === 'slippery_finish')).toBe(true)
  })

  it('warns about a big tile over a wooden floor', () => {
    const warnings = advice(
      area(),
      twentyFour,
      { ...materials, underlayment: 'plywood' },
    )
    expect(warnings.some((w) => w.code === 'large_tile_floor')).toBe(true)
  })

  it('warns when the allowance is under what the pattern needs', () => {
    const warnings = advice(area({ patternId: 'herringbone', wastePct: 0 }), twelveByTwentyFour)
    expect(warnings.some((w) => w.code === 'waste_below_recommended')).toBe(true)
  })

  it('says nothing when the allowance is enough', () => {
    const warnings = advice(area({ patternId: 'herringbone', wastePct: 20 }), twelveByTwentyFour)
    expect(warnings.some((w) => w.code === 'waste_below_recommended')).toBe(false)
  })
})

describe('the advice on the whole job', () => {
  const tiles = new Map<string, TileSpec>([
    [twelveByTwelve.id, twelveByTwelve],
    [twelveByTwentyFour.id, twelveByTwentyFour],
  ])

  it('says something when there is nothing to do', () => {
    const warnings = adviseProject([], tiles, materials, [])
    expect(warnings.some((w) => w.code === 'no_areas')).toBe(true)
  })

  it('warns when two areas use a different joint', () => {
    const other = { ...twelveByTwelve, id: 'other', groutWidthMm: 6.35 }
    const allTiles = new Map(tiles)
    allTiles.set(other.id, other)
    const warnings = adviseProject(
      [area({ tileId: twelveByTwelve.id }), area({ id: 'a2', tileId: other.id })],
      allTiles,
      materials,
      [],
    )
    expect(warnings.some((w) => w.code === 'mismatched_joints')).toBe(true)
  })

  it('warns when two areas use a different grout colour', () => {
    const other = { ...twelveByTwelve, id: 'other', groutColor: '#334455' }
    const allTiles = new Map(tiles)
    allTiles.set(other.id, other)
    const warnings = adviseProject(
      [area({ tileId: twelveByTwelve.id }), area({ id: 'a2', tileId: other.id })],
      allTiles,
      materials,
      [],
    )
    expect(warnings.some((w) => w.code === 'mismatched_grout')).toBe(true)
  })

  it('says nothing when the joints all match', () => {
    const warnings = adviseProject(
      [area({ tileId: twelveByTwelve.id }), area({ id: 'a2', tileId: twelveByTwelve.id })],
      tiles,
      materials,
      [],
    )
    expect(warnings.some((w) => w.code === 'mismatched_joints')).toBe(false)
  })
})
