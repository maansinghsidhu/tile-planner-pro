import { describe, expect, it } from 'vitest'
import { calculate, calculateArea, groupIntoRooms, type TileProject } from './engine'
import { tileFromPreset, TILE_PRESETS } from './tiles'
import type { Area, MaterialSettings } from './types'

/**
 * The whole calculation, end to end.
 *
 * The numbers below were worked out by hand and are the ones the app will
 * show. If any of them change, something in the engine has moved.
 */

const materials: MaterialSettings = {
  trowel: '1/2x1/2',
  underlayment: 'cement-board',
  waterproof: false,
  edgeTrim: false,
}

const twelveByTwentyFour = tileFromPreset(
  TILE_PRESETS.find((p) => p.id === 'rect-12x24')!,
)

function area(over: Partial<Area> = {}): Area {
  return {
    id: 'a1',
    name: 'Bathroom floor',
    kind: 'floor',
    lengthMm: 2400,
    widthMm: 1800,
    tileId: twelveByTwentyFour.id,
    patternId: 'stack',
    origin: 'corner',
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
    ...over,
  }
}

function project(over: Partial<TileProject> = {}): TileProject {
  return {
    areas: [area()],
    tiles: [twelveByTwentyFour],
    materials,
    ...over,
  }
}

describe('calculateArea', () => {
  it('works out the area of the room', () => {
    const result = calculateArea(area(), twelveByTwentyFour, materials)
    expect(result.areaSqm).toBeCloseTo(4.32, 6)
    expect(result.netAreaSqm).toBeCloseTo(4.32, 6)
  })

  it('takes a hole out of the area', () => {
    const result = calculateArea(
      area({
        cutouts: [{ id: 'd', name: 'Door', xMm: 1000, yMm: 0, widthMm: 800, heightMm: 800 }],
      }),
      twelveByTwentyFour,
      materials,
    )
    expect(result.netAreaSqm).toBeCloseTo(4.32 - 0.64, 6)
  })

  it('counts more tiles than a plain division of the area', () => {
    const result = calculateArea(area({ patternId: 'herringbone' }), twelveByTwentyFour, materials)
    // What every other calculator says.
    const tileAreaSqm = (twelveByTwentyFour.lengthMm * twelveByTwentyFour.widthMm) / 1e6
    const naive = Math.ceil(4.32 / tileAreaSqm)
    expect(result.naiveTiles).toBe(naive)
    // What the layout says.
    expect(result.tilesFromLayout).toBeGreaterThan(naive)
  })

  it('counts the tiles it has to buy, with the waste on top', () => {
    const result = calculateArea(area(), twelveByTwentyFour, materials)
    expect(result.tilesToBuy).toBe(
      Math.ceil(result.tilesFromLayout * (1 + result.totalWastePct / 100)),
    )
    expect(result.tilesToBuy).toBeGreaterThanOrEqual(result.tilesFromLayout)
  })

  it('works out the boxes', () => {
    const result = calculateArea(area(), twelveByTwentyFour, materials)
    expect(result.boxes).toBe(Math.ceil(result.tilesToBuy / twelveByTwentyFour.tilesPerBox))
    expect(result.tilesPerBox).toBe(8)
  })

  it('works out the grout from the joint the layout leaves', () => {
    const result = calculateArea(area(), twelveByTwentyFour, materials)
    expect(result.groutAreaSqm).toBeGreaterThan(0)
    // The joint area is what is left of the room once the tiles are in it.
    const kept = result.placements.reduce((s, p) => s + p.keptAreaSqm, 0)
    expect(result.groutAreaSqm).toBeCloseTo(result.netAreaSqm - kept, 9)
    expect(result.groutKg).toBeGreaterThan(0)
    expect(result.groutBags).toBeGreaterThanOrEqual(1)
  })

  it('works out the length of the joint', () => {
    const result = calculateArea(area(), twelveByTwentyFour, materials)
    // The joint area is the length of the joint times its width.
    expect(result.jointLengthM).toBeCloseTo(
      result.groutAreaSqm / (twelveByTwentyFour.groutWidthMm / 1000),
      6,
    )
  })

  it('says how much of the tile was thrown away', () => {
    const result = calculateArea(area({ patternId: 'herringbone' }), twelveByTwentyFour, materials)
    expect(result.discardedAreaSqm).toBeGreaterThan(0)
    expect(result.layoutWastePct).toBeGreaterThan(0)
  })

  it('adds the allowance on top of what the layout wastes', () => {
    const result = calculateArea(area({ wastePct: 10 }), twelveByTwentyFour, materials)
    expect(result.totalWastePct).toBeCloseTo(result.layoutWastePct + 10, 9)
    expect(result.recommendedWastePct).toBeGreaterThan(0)
  })

  it('uses the height of the wall for a wall', () => {
    const result = calculateArea(
      area({ kind: 'wall', lengthMm: 3000, widthMm: 2400, heightMm: 2400 }),
      twelveByTwentyFour,
      materials,
    )
    // A wall is as long as it is wide and as tall as it is high.
    expect(result.lengthMm).toBe(3000)
    expect(result.widthMm).toBe(2400)
    expect(result.netAreaSqm).toBeCloseTo(7.2, 6)
  })
})

describe('grouping the areas into rooms', () => {
  const wall = (id: string, side: 'north' | 'east' | 'south' | 'west') => ({
    id,
    name: `${side} wall`,
    kind: 'wall' as const,
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    side,
    tileId: twelveByTwentyFour.id,
    patternId: 'stack' as const,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  })

  it('puts a floor and its walls in one room', () => {
    const rooms = groupIntoRooms([
      area({ id: 'floor' }),
      wall('n', 'north'),
      wall('e', 'east'),
    ])
    expect(rooms.length).toBe(1)
    expect(rooms[0].floorAreaId).toBe('floor')
    expect(rooms[0].walls.length).toBe(2)
    expect(rooms[0].heightMm).toBe(2400)
  })

  it('says which side each wall is on', () => {
    const rooms = groupIntoRooms([area({ id: 'floor' }), wall('n', 'north'), wall('w', 'west')])
    const sides = rooms[0].walls.map((w) => w.side).sort()
    expect(sides).toEqual(['north', 'west'])
  })

  it('leaves a wall on its own as a room of its own', () => {
    const rooms = groupIntoRooms([wall('n', 'north')])
    expect(rooms.length).toBe(1)
    expect(rooms[0].floorAreaId).toBeNull()
    expect(rooms[0].walls.length).toBe(1)
  })

  it('does not put a wall in two rooms', () => {
    const rooms = groupIntoRooms([
      area({ id: 'floor', heightMm: 2400 }),
      area({ id: 'floor2', heightMm: 2000 }),
      wall('n', 'north'),
    ])
    expect(rooms.length).toBe(2)
    const allWalls = rooms.flatMap((r) => r.walls)
    expect(allWalls.length).toBe(1)
  })

  it('leaves out the areas that are turned off', () => {
    const rooms = groupIntoRooms([area({ id: 'floor' }), area({ id: 'off', enabled: false })])
    expect(rooms.length).toBe(1)
  })

  it('has no rooms when there is nothing to do', () => {
    expect(groupIntoRooms([])).toEqual([])
  })
})

describe('calculate', () => {
  it('adds the areas up', () => {
    const result = calculate(
      project({
        areas: [
          area({ id: 'a1', name: 'Floor' }),
          area({ id: 'a2', name: 'Wall', kind: 'wall', lengthMm: 3000, widthMm: 2400, heightMm: 2400 }),
        ],
      }),
    )
    expect(result.areas.length).toBe(2)
    expect(result.totals.areaSqm).toBeCloseTo(4.32 + 7.2, 6)
  })

  it('leaves out an area that is turned off', () => {
    const result = calculate(project({ areas: [area({ enabled: false })] }))
    expect(result.areas.length).toBe(0)
  })

  it('says so when an area has no tile', () => {
    const result = calculate(project({ areas: [area({ tileId: 'missing' })] }))
    expect(result.areas.length).toBe(0)
    expect(result.warnings.some((w) => w.code === 'missing_tile')).toBe(true)
  })

  it('works out the mortar for the whole job', () => {
    const result = calculate(project())
    expect(result.totals.mortarBags).toBeGreaterThanOrEqual(1)
  })

  it('works out the underlayment for the floors', () => {
    const result = calculate(project())
    // Four and a bit square metres, with ten percent on top.
    expect(result.totals.underlaymentSqm).toBeCloseTo(4.32 * 1.1, 6)
    expect(result.totals.underlaymentSheets).toBeGreaterThanOrEqual(1)
  })

  it('works out the waterproofing when it is asked for', () => {
    const dry = calculate(project())
    expect(dry.totals.waterproofSqm).toBe(0)
    expect(dry.totals.waterproofKits).toBe(0)

    const wet = calculate(project({ materials: { ...materials, waterproof: true } }))
    expect(wet.totals.waterproofSqm).toBeCloseTo(4.32, 6)
    expect(wet.totals.waterproofKits).toBeGreaterThanOrEqual(1)
  })

  it('works out the perimeter and the trim', () => {
    const result = calculate(project())
    expect(result.totals.perimeterM).toBeCloseTo(8.4, 6)
    expect(result.totals.trimPieces).toBeGreaterThanOrEqual(1)
  })

  it('adds up the cost when a price is known', () => {
    const priced = { ...twelveByTwentyFour, priceId: 'tile.porcelain' }
    const result = calculate({ ...project(), tiles: [priced] }, {
      tilePrices: { 'tile.porcelain': { low: 3, high: 12 } },
    })
    expect(result.totals.tileCostLow).not.toBeNull()
    expect(result.totals.tileCostHigh).toBeGreaterThan(result.totals.tileCostLow ?? 0)
  })

  it('does not guess a cost when it does not know one', () => {
    const result = calculate(project())
    expect(result.totals.tileCostLow).toBeNull()
    expect(result.totals.tileCostHigh).toBeNull()
  })

  it('brings the warnings through', () => {
    const result = calculate(
      project({
        areas: [
          area({
            patternId: 'herringbone',
            wastePct: 0,
          }),
        ],
      }),
    )
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.areas[0].warnings.length).toBeGreaterThan(0)
  })
})
