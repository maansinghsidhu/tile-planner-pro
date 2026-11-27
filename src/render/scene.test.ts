import { describe, expect, it } from 'vitest'
import { calculate } from '@/engine'
import { tileFromPreset, TILE_PRESETS } from '@/engine/tiles'
import { buildRoomScene, buildScene, summariseCuts } from './scene'

const tile = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-12x24')!)

function resultFor(patternId: string, lengthMm = 2400, widthMm = 1800) {
  const area = {
    id: 'a1',
    name: 'Bathroom floor',
    kind: 'floor' as const,
    lengthMm,
    widthMm,
    tileId: tile.id,
    patternId: patternId as never,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  }
  return calculate({
    areas: [area],
    tiles: [tile],
    materials: {
      trowel: '1/2x1/2' as const,
      underlayment: 'cement-board' as const,
      waterproof: false,
      edgeTrim: false,
    },
  }).areas[0]
}

describe('building a scene from a result', () => {
  it('brings every tile across', () => {
    const result = resultFor('stack')
    const scene = buildScene(result, tile, { kind: 'floor' })
    expect(scene.tiles.length).toBe(result.placements.length)
  })

  it('brings the size of the surface across', () => {
    const scene = buildScene(resultFor('stack'), tile)
    expect(scene.widthMm).toBe(2400)
    expect(scene.heightMm).toBe(1800)
  })

  it('brings the joint across', () => {
    const scene = buildScene(resultFor('stack'), tile)
    expect(scene.groutMm).toBe(tile.groutWidthMm)
    expect(scene.groutColor).toBe(tile.groutColor)
  })

  it('brings the design across', () => {
    const scene = buildScene(resultFor('stack'), tile)
    expect(scene.designId).toBe(tile.designId)
  })

  it('keeps the turn of a tile that is on its corner', () => {
    const result = resultFor('diagonal')
    const scene = buildScene(result, tile)
    expect(scene.tiles.some((t) => t.rotationDeg !== 0)).toBe(true)
  })

  it('keeps which tiles were cut', () => {
    const result = resultFor('herringbone')
    const scene = buildScene(result, tile)
    expect(scene.tiles.filter((t) => t.cut).length).toBe(result.cutTiles)
  })

  it('puts the placement where it was', () => {
    const result = resultFor('stack')
    const scene = buildScene(result, tile)
    for (let i = 0; i < scene.tiles.length; i++) {
      expect(scene.tiles[i].xMm).toBe(result.placements[i].xMm)
      expect(scene.tiles[i].yMm).toBe(result.placements[i].yMm)
      expect(scene.tiles[i].widthMm).toBe(result.placements[i].widthMm)
      expect(scene.tiles[i].heightMm).toBe(result.placements[i].heightMm)
    }
  })
})

describe('the cut list', () => {
  it('groups the pieces of a size together', () => {
    const summary = summariseCuts([
      { areaId: 'a', widthMm: 100, heightMm: 200, edge: 'end' },
      { areaId: 'a', widthMm: 100, heightMm: 200, edge: 'end' },
      { areaId: 'a', widthMm: 50, heightMm: 200, edge: 'end' },
    ])
    expect(summary.length).toBe(2)
    const big = summary.find((s) => s.widthMm === 100)!
    expect(big.count).toBe(2)
  })

  it('puts the commonest size first', () => {
    const summary = summariseCuts([
      { areaId: 'a', widthMm: 50, heightMm: 200, edge: 'end' },
      { areaId: 'a', widthMm: 100, heightMm: 200, edge: 'end' },
      { areaId: 'a', widthMm: 100, heightMm: 200, edge: 'end' },
    ])
    expect(summary[0].widthMm).toBe(100)
  })

  it('has nothing in it when nothing was cut', () => {
    expect(summariseCuts([])).toEqual([])
  })

  it('is the cut list of the result', () => {
    const result = resultFor('herringbone')
    const scene = buildScene(result, tile)
    const total = scene.cuts.reduce((s, c) => s + c.count, 0)
    expect(total).toBe(result.cuts.length)
  })
})

describe('putting a room together', () => {
  it('keeps the floor and the walls apart', () => {
    const floor = buildScene(resultFor('herringbone'), tile, { kind: 'floor' })
    const wall = buildScene(resultFor('stack', 3000, 2400), tile, { kind: 'wall', side: 'north' })
    const room = buildRoomScene(
      { id: 'r', name: 'Bathroom', lengthMm: 3000, widthMm: 2400, heightMm: 2400 },
      floor,
      [{ side: 'north', surface: wall }],
    )
    expect(room.floor).toBe(floor)
    expect(room.walls.length).toBe(1)
    expect(room.heightMm).toBe(2400)
  })

  it('copes with a room that has no floor', () => {
    const room = buildRoomScene(
      { id: 'r', name: 'A wall', lengthMm: 3000, widthMm: 2400, heightMm: 2400 },
      null,
      [],
    )
    expect(room.floor).toBeNull()
    expect(room.walls.length).toBe(0)
  })
})
