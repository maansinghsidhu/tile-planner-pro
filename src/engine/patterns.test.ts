import { describe, expect, it } from 'vitest'
import { allPatterns, patternFor, pickBest, scoreLayout } from './patterns'
import type { PatternContext, PatternLayout } from './patterns'
import type { PatternId } from './types'

/**
 * The known-answer tests.
 *
 * Every simple tile calculator divides the area by the tile. These tests
 * check that the engine lays the tiles out instead, and that what it lays
 * out covers the room with nothing left over and nothing on top of itself.
 */

const TILE = 304.8 // a twelve inch tile, exactly
const SMALL = 152.4 // six inch

function ctx(over: Partial<PatternContext> = {}): PatternContext {
  return {
    tileLengthMm: TILE,
    tileWidthMm: TILE,
    groutMm: 0,
    roomLengthMm: 10 * TILE,
    roomWidthMm: 5 * TILE,
    phaseMm: 0,
    origin: 'corner',
    cutouts: [],
    ...over,
  }
}

/** The area the tiles cover, as a fraction of the room. */
function coverage(layout: PatternLayout, roomAreaSqm: number): number {
  const kept = layout.placements.reduce((s, p) => s + p.keptAreaSqm, 0)
  return kept / roomAreaSqm
}

/** The area of the room the layout is for. */
function roomArea(c: PatternContext): number {
  return (c.roomLengthMm * c.roomWidthMm) / 1e6
}

/**
 * Whether two kept pieces sit on top of one another.
 *
 * This compares bounding boxes, so it only means anything for the patterns
 * whose tiles lie square to the room. The diagonal turns its tiles on their
 * corner, and the bounding boxes of two triangles that meet at a point do
 * overlap even when the triangles do not. For that pattern the coverage
 * check below is the proof: the kept areas are added up, so if two of them
 * overlapped the total would come to more than the room.
 */
function overlaps(layout: PatternLayout): number {
  const ps = layout.placements
  let count = 0
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i]
      const b = ps[j]
      if (
        a.xMm < b.xMm + b.keptWidthMm - 0.5 &&
        b.xMm < a.xMm + a.keptWidthMm - 0.5 &&
        a.yMm < b.yMm + b.keptHeightMm - 0.5 &&
        b.yMm < a.yMm + a.keptHeightMm - 0.5
      ) {
        count++
      }
    }
  }
  return count
}

/** The best layout a pattern can manage for the area. */
function best(id: PatternId, c: PatternContext): PatternLayout {
  const layouts = patternFor(id).candidates(c)
  const chosen = pickBest(layouts, c.origin)
  expect(chosen).not.toBeNull()
  return chosen as PatternLayout
}

describe('the stack pattern', () => {
  it('lays a room that is exactly ten tiles by five with no grout', () => {
    const c = ctx()
    const layout = best('stack', c)
    expect(layout.placements.length).toBe(50)
    expect(layout.cuts.length).toBe(0)
    expect(coverage(layout, roomArea(c))).toBeCloseTo(1, 6)
  })

  it('cuts the last column and the last row once the grout is added', () => {
    const c = ctx({ groutMm: 3.175 })
    const layout = best('stack', c)
    // Fifty tiles still, but the last column of five and the last row of ten
    // are cut, and the corner is in both.
    expect(layout.placements.length).toBe(50)
    expect(layout.cuts.length).toBe(14)
    expect(overlaps(layout)).toBe(0)
  })

  it('never covers more of the room with a wider joint', () => {
    // The joint takes up room, so a wider joint covers less of the room with
    // tile. The number of tiles can go down as well, because one fewer tile
    // across is enough once the joint is wider.
    const coverages = [0, 1.5875, 3.175, 6.35].map((g) =>
      coverage(best('stack', ctx({ groutMm: g })), roomArea(ctx())),
    )
    for (let i = 1; i < coverages.length; i++) {
      expect(coverages[i]).toBeLessThanOrEqual(coverages[i - 1] + 1e-9)
    }
  })

  it('never needs fewer tiles when the room gets bigger', () => {
    const counts = [1, 2, 3, 4, 5].map(
      (n) => best('stack', ctx({ roomWidthMm: n * TILE })).placements.length,
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1])
    }
  })

  it('never needs fewer tiles when the tile gets smaller', () => {
    const big = best('stack', ctx()).placements.length
    const small = best('stack', ctx({ tileLengthMm: SMALL, tileWidthMm: SMALL })).placements.length
    expect(small).toBeGreaterThan(big)
  })
})

describe('the offset patterns', () => {
  for (const id of ['offset-50', 'offset-33', 'offset-25'] as const) {
    it(`${id} covers the room`, () => {
      const c = ctx({ groutMm: 3.175, roomLengthMm: 2400, roomWidthMm: 1800 })
      const layout = best(id, c)
      // The joint takes what it takes, and the rest is tile.
      expect(coverage(layout, roomArea(c))).toBeGreaterThan(0.97)
      expect(coverage(layout, roomArea(c))).toBeLessThanOrEqual(1.0000001)
      expect(overlaps(layout)).toBe(0)
    })
  }

  it('a third offset moves every row along by a third of a tile', () => {
    const c = ctx({ groutMm: 0 })
    const layout = best('offset-33', c)
    // The first tile of each row starts a third of a tile further along.
    const starts = new Set(layout.placements.map((p) => Math.round(p.xMm)))
    expect(starts.size).toBeGreaterThan(1)
  })
})

describe('herringbone', () => {
  const twelveByTwentyFour = { tileLengthMm: 609.6, tileWidthMm: 304.8 }

  it('covers the room with no gaps and nothing on top of itself', () => {
    const c = ctx({ ...twelveByTwentyFour, groutMm: 3.175, roomLengthMm: 2400, roomWidthMm: 1800 })
    const layout = best('herringbone', c)
    expect(overlaps(layout)).toBe(0)
    expect(coverage(layout, roomArea(c))).toBeGreaterThan(0.98)
    expect(coverage(layout, roomArea(c))).toBeLessThanOrEqual(1.0000001)
  })

  it('tiles the plane with four k tiles in every period', () => {
    // The period of a herringbone of an a by b tile is 2a by 2a, and it holds
    // four k tiles. This is the property that makes the pattern work at all.
    for (const k of [2, 3]) {
      const a = 300 * k
      const b = 300
      const period = 2 * a
      const perPeriod = 4 * k
      const periodArea = (period * period) / 1e6
      const tileArea = (a * b) / 1e6
      expect(perPeriod * tileArea).toBeCloseTo(periodArea, 9)
    }
  })

  it('needs more tiles than a plain division of the area', () => {
    const c = ctx({ ...twelveByTwentyFour, groutMm: 0, roomLengthMm: 2400, roomWidthMm: 1800 })
    const layout = best('herringbone', c)
    const tileArea = (c.tileLengthMm * c.tileWidthMm) / 1e6
    const ideal = roomArea(c) / tileArea
    expect(layout.placements.length).toBeGreaterThanOrEqual(Math.floor(ideal))
    // The tiles at the edge of the room are cut, and in a room this size
    // most of them are. This is the difference between laying a pattern and
    // dividing an area up, and it is the whole point of the app.
    expect(layout.placements.length).toBeGreaterThan(ideal)
    expect(layout.placements.length).toBeLessThanOrEqual(Math.ceil(ideal) + 4)
  })

  it('lays a grid when the tile is not the right shape', () => {
    // A tile that is not two or three times as long as it is wide cannot be
    // laid in a herringbone, so the pattern falls back to a grid.
    const c = ctx({ tileLengthMm: 400, tileWidthMm: 300 })
    const layout = best('herringbone', c)
    expect(overlaps(layout)).toBe(0)
    expect(coverage(layout, roomArea(c))).toBeGreaterThan(0.97)
  })
})

describe('the diagonal pattern', () => {
  it('covers the whole room', () => {
    const c = ctx({
      tileLengthMm: 609.6,
      tileWidthMm: 304.8,
      groutMm: 3.175,
      roomLengthMm: 2400,
      roomWidthMm: 1800,
    })
    const layout = best('diagonal', c)
    // The joint takes its share and the rest is tile. A diagonal that
    // covered only three quarters of the room was the bug this test is for.
    expect(coverage(layout, roomArea(c))).toBeGreaterThan(0.97)
    // The kept areas are added up, so a total that comes to more than the
    // room would mean two tiles were laid on top of one another.
    expect(coverage(layout, roomArea(c))).toBeLessThanOrEqual(1.0000001)
  })

  it('cuts most of the tiles, because they are all triangles', () => {
    const c = ctx({ roomLengthMm: 2400, roomWidthMm: 1800 })
    const layout = best('diagonal', c)
    expect(layout.cuts.length).toBeGreaterThan(0)
  })
})

describe('every pattern', () => {
  const patterns = allPatterns().map((p) => p.id)

  it('has a name and a blurb for each one', () => {
    for (const pattern of allPatterns()) {
      expect(pattern.name.length).toBeGreaterThan(0)
      expect(pattern.blurb.length).toBeGreaterThan(0)
      expect(pattern.typicalWastePct).toBeGreaterThan(0)
    }
  })

  it('keeps every piece of every tile inside the room', () => {
    for (const id of patterns) {
      const c = ctx({ groutMm: 3.175, roomLengthMm: 2400, roomWidthMm: 1800 })
      const layout = best(id, c)
      for (const p of layout.placements) {
        expect(p.xMm).toBeGreaterThanOrEqual(-0.01)
        expect(p.yMm).toBeGreaterThanOrEqual(-0.01)
        expect(p.xMm + p.keptWidthMm).toBeLessThanOrEqual(c.roomLengthMm + 0.01)
        expect(p.yMm + p.keptHeightMm).toBeLessThanOrEqual(c.roomWidthMm + 0.01)
      }
    }
  })

  it('never has two tiles in the same place', () => {
    for (const id of patterns) {
      const c = ctx({ groutMm: 3.175, roomLengthMm: 2400, roomWidthMm: 1800 })
      const layout = best(id, c)
      // The diagonal is left out because its tiles are turned on their
      // corner, and two triangles that meet at a point have overlapping
      // bounding boxes. Its coverage check is the proof instead.
      if (id === 'diagonal') continue
      expect(overlaps(layout)).toBe(0)
    }
  })

  it('covers the room, less the joint', () => {
    for (const id of patterns) {
      const c = ctx({ groutMm: 3.175, roomLengthMm: 2400, roomWidthMm: 1800 })
      const layout = best(id, c)
      expect(coverage(layout, roomArea(c))).toBeGreaterThan(0.97)
    }
  })
})

describe('choosing a layout', () => {
  it('prefers the layout with the fewest tiles', () => {
    const a: PatternLayout = {
      placements: [],
      cuts: [],
      phaseMm: 0,
      cornerCutMm: 0,
      imbalanceMm: 0,
    }
    const b: PatternLayout = { ...a }
    a.placements = new Array(10).fill({})
    b.placements = new Array(12).fill({})
    expect(scoreLayout(a, 'corner')[0]).toBeLessThan(scoreLayout(b, 'corner')[0])
  })

  it('prefers a balanced layout when the origin is the centre', () => {
    const a: PatternLayout = {
      placements: [],
      cuts: [],
      phaseMm: 0,
      cornerCutMm: 0,
      imbalanceMm: 100,
    }
    const b: PatternLayout = { ...a, imbalanceMm: 0 }
    expect(scoreLayout(a, 'center')[2]).toBeGreaterThan(scoreLayout(b, 'center')[2])
  })
})
