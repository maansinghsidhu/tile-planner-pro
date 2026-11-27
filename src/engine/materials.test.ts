import { describe, expect, it } from 'vitest'
import {
  CEMENT_BOARD_SQFT,
  GROUT_BAG_KG,
  groutFor,
  groutPerSqm,
  levellingBags,
  perimeterMetres,
  thinsetBags,
  thinsetCoverageSqft,
  trimPieces,
  underlaymentSheets,
  wallAreaSqm,
  waterproofKits,
} from './materials'

describe('thinset', () => {
  it('covers more with a smaller notch', () => {
    // A smaller notch lays less mortar, so a bag goes further. This is the
    // opposite of what the numbers used to say.
    expect(thinsetCoverageSqft('1/4x1/4', 304.8)).toBeGreaterThan(
      thinsetCoverageSqft('1/2x1/2', 304.8),
    )
    expect(thinsetCoverageSqft('1/2x1/2', 304.8)).toBeGreaterThan(
      thinsetCoverageSqft('3/4x9/16', 304.8),
    )
  })

  it('covers less when the tile is bigger', () => {
    // A big tile needs a deeper comb, so there is less mortar to the square.
    expect(thinsetCoverageSqft('1/2x1/2', 914.4)).toBeLessThan(
      thinsetCoverageSqft('1/2x1/2', 152.4),
    )
  })

  it('works out the bags', () => {
    // Forty square feet at fifty square feet a bag is one bag.
    expect(thinsetBags(40 * 0.09290304, '1/2x1/2', 304.8)).toBe(1)
    expect(thinsetBags(120 * 0.09290304, '1/2x1/2', 304.8)).toBe(3)
  })

  it('needs no bags for no area', () => {
    expect(thinsetBags(0, '1/2x1/2', 304.8)).toBe(0)
  })
})

describe('underlayment', () => {
  it('counts cement board sheets', () => {
    // A sheet is three by five feet.
    expect(CEMENT_BOARD_SQFT).toBe(15)
    // One and a half square metres is about sixteen square feet, so two
    // sheets with a bit left over.
    expect(underlaymentSheets(1.5, 'cement-board')).toBe(2)
    // Ten square metres is a hundred and seven square feet.
    expect(underlaymentSheets(10, 'cement-board')).toBe(8)
  })

  it('needs no sheets when there is no underlayment', () => {
    expect(underlaymentSheets(100, 'none')).toBe(0)
  })

  it('counts the bags of levelling compound', () => {
    expect(levellingBags(10)).toBe(1)
    expect(levellingBags(0)).toBe(0)
  })
})

describe('grout', () => {
  it('fills the joint to the depth of the tile', () => {
    const grout = groutFor(1, 10)
    // One square metre of joint, eleven millimetres deep, with twelve
    // percent on top.
    expect(grout.litres).toBeCloseTo(11 * 1.12, 6)
  })

  it('weighs more for a thicker tile', () => {
    expect(groutFor(1, 20).kg).toBeGreaterThan(groutFor(1, 10).kg)
  })

  it('counts the bags', () => {
    const grout = groutFor(1, 10)
    expect(grout.bags).toBe(Math.ceil(grout.kg / GROUT_BAG_KG))
  })

  it('has a rule of thumb for a square metre of tile', () => {
    // A twelve inch tile with a sixteenth of an inch joint.
    const per = groutPerSqm(304.8, 304.8, 1.5875)
    expect(per).toBeGreaterThan(0)
    expect(per).toBeLessThan(100)
  })
})

describe('the edges', () => {
  it('measures the perimeter of a room', () => {
    expect(perimeterMetres(2400, 1800)).toBeCloseTo(8.4, 9)
  })

  it('counts the trim pieces', () => {
    // A piece is about a foot long.
    expect(trimPieces(8.4)).toBe(28)
    expect(trimPieces(0)).toBe(0)
  })

  it('measures a wall', () => {
    // Four by three metres is fourteen metres of wall all round, and two and
    // a half metres of it high.
    expect(wallAreaSqm(4000, 3000, 2500)).toBeCloseTo(35, 6)
  })
})

describe('waterproofing', () => {
  it('counts the kits', () => {
    expect(waterproofKits(9.29)).toBe(1)
    expect(waterproofKits(0)).toBe(0)
  })
})
