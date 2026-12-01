import { describe, expect, it } from 'vitest'
import { pickBest, patternFor } from './patterns'
import type { PatternContext } from './patterns'
import type { PatternId } from './types'

/**
 * The property sweep.
 *
 * The known-answer tests check the engine on rooms that were worked out by
 * hand. These check it on rooms nobody worked out by hand: five hundred
 * random ones, every pattern, and three rules that must hold every time.
 *
 * The seed is fixed, so a failure can be reproduced.
 */

/** A small random number generator, so the cases never change. */
function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PATTERNS: PatternId[] = [
  'stack',
  'offset-50',
  'offset-33',
  'offset-25',
  'herringbone',
  'diagonal',
]

/** The tile sizes a tiler actually sells, in millimetres. */
const TILES: { lengthMm: number; widthMm: number }[] = [
  { lengthMm: 304.8, widthMm: 304.8 },
  { lengthMm: 609.6, widthMm: 304.8 },
  { lengthMm: 914.4, widthMm: 304.8 },
  { lengthMm: 609.6, widthMm: 609.6 },
  { lengthMm: 457.2, widthMm: 457.2 },
  { lengthMm: 152.4, widthMm: 152.4 },
]

/** The joint widths that are sold. */
const JOINTS = [0, 1.5875, 3.175, 6.35]

function coverage(layout: { placements: { keptAreaSqm: number }[] }, roomAreaSqm: number): number {
  return layout.placements.reduce((s, p) => s + p.keptAreaSqm, 0) / roomAreaSqm
}

describe('the engine holds its rules on any room', () => {
  it('covers the room and never lays two tiles in the same place', () => {
    const rand = random(20261127)
    let checked = 0

    for (let i = 0; i < 500; i++) {
      const tile = TILES[Math.floor(rand() * TILES.length)]
      const id = PATTERNS[Math.floor(rand() * PATTERNS.length)]
      const ctx: PatternContext = {
        tileLengthMm: tile.lengthMm,
        tileWidthMm: tile.widthMm,
        groutMm: JOINTS[Math.floor(rand() * JOINTS.length)],
        roomLengthMm: Math.round(600 + rand() * 3600),
        roomWidthMm: Math.round(600 + rand() * 3600),
        phaseMm: 0,
        origin: rand() < 0.5 ? 'corner' : 'center',
        cutouts: [],
      }

      const layout = pickBest(patternFor(id).candidates(ctx), ctx.origin)
      expect(layout, `${id} gave no layout`).not.toBeNull()
      const chosen = layout!

      const roomAreaSqm = (ctx.roomLengthMm * ctx.roomWidthMm) / 1e6

      // One: the tiles cover the room, less the joint, and no more. A total
      // over the room would mean two tiles were laid on top of one another.
      const cover = coverage(chosen, roomAreaSqm)
      expect(cover).toBeGreaterThan(0.9)
      expect(cover).toBeLessThanOrEqual(1.0000001)

      // Two: every piece of every tile is inside the room.
      for (const p of chosen.placements) {
        expect(p.xMm).toBeGreaterThanOrEqual(-0.01)
        expect(p.yMm).toBeGreaterThanOrEqual(-0.01)
        expect(p.xMm + p.keptWidthMm).toBeLessThanOrEqual(ctx.roomLengthMm + 0.01)
        expect(p.yMm + p.keptHeightMm).toBeLessThanOrEqual(ctx.roomWidthMm + 0.01)
      }

      checked++
    }

    expect(checked).toBe(500)
  }, 20_000)

  it('never needs fewer tiles when the room gets bigger', () => {
    const rand = random(918273)
    for (let i = 0; i < 60; i++) {
      const tile = TILES[Math.floor(rand() * TILES.length)]
      const id = PATTERNS[Math.floor(rand() * PATTERNS.length)]
      const groutMm = JOINTS[Math.floor(rand() * JOINTS.length)]
      const lengthMm = Math.round(900 + rand() * 2400)
      const widthMm = Math.round(900 + rand() * 2400)

      const count = (l: number, w: number) => {
        const ctx: PatternContext = {
          tileLengthMm: tile.lengthMm,
          tileWidthMm: tile.widthMm,
          groutMm,
          roomLengthMm: l,
          roomWidthMm: w,
          phaseMm: 0,
          origin: 'corner',
          cutouts: [],
        }
        const chosen = pickBest(patternFor(id).candidates(ctx), 'corner')
        return chosen ? chosen.placements.length : 0
      }

      const small = count(lengthMm, widthMm)
      const bigger = count(lengthMm + 300, widthMm + 300)
      expect(bigger).toBeGreaterThanOrEqual(small)
    }
  })

  it('needs more grout as the joint gets wider', () => {
    // The obvious rule, that a wider joint means more tiles, is not true.
    // The joint takes up room, so a wide joint can mean one tile fewer
    // across. What does not change is that there is more joint to fill.
    const rand = random(564738)
    for (let i = 0; i < 60; i++) {
      const tile = TILES[Math.floor(rand() * TILES.length)]
      const id = PATTERNS[Math.floor(rand() * PATTERNS.length)]
      const lengthMm = Math.round(900 + rand() * 2400)
      const widthMm = Math.round(900 + rand() * 2400)

      const jointArea = (g: number) => {
        const ctx: PatternContext = {
          tileLengthMm: tile.lengthMm,
          tileWidthMm: tile.widthMm,
          groutMm: g,
          roomLengthMm: lengthMm,
          roomWidthMm: widthMm,
          phaseMm: 0,
          origin: 'corner',
          cutouts: [],
        }
        const chosen = pickBest(patternFor(id).candidates(ctx), 'corner')
        if (!chosen) return 0
        const roomAreaSqm = (lengthMm * widthMm) / 1e6
        const kept = chosen.placements.reduce((s, p) => s + p.keptAreaSqm, 0)
        return roomAreaSqm - kept
      }

      expect(jointArea(6.35)).toBeGreaterThan(jointArea(1.5875))
    }
  })
})
