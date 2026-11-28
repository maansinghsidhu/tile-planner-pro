import { describe, expect, it } from 'vitest'
import { confidencePercent, KNOWN_LENGTHS, lengthFromCount, sizeFromCount } from './scale'

describe('working a size out from a count', () => {
  it('divides the known length by the count', () => {
    // A door is 762 mm and it spans three tiles.
    expect(sizeFromCount(762, 3)).toBeCloseTo(254, 6)
  })

  it('multiplies the tile size by the count for a run', () => {
    expect(lengthFromCount(300, 12)).toBeCloseTo(3600, 6)
  })

  it('says nothing when there is nothing to go on', () => {
    expect(sizeFromCount(0, 5)).toBe(0)
    expect(sizeFromCount(762, 0)).toBe(0)
    expect(sizeFromCount(Number.NaN, 5)).toBe(0)
    expect(lengthFromCount(300, 0)).toBe(0)
    expect(lengthFromCount(0, 12)).toBe(0)
  })

  it('round trips', () => {
    const size = sizeFromCount(914, 4)
    expect(lengthFromCount(size, 9)).toBeCloseTo(size * 9, 6)
  })
})

describe('the things you can measure against', () => {
  it('are all a plausible size', () => {
    for (const known of KNOWN_LENGTHS) {
      expect(known.mm).toBeGreaterThan(50)
      expect(known.mm).toBeLessThan(3000)
      expect(known.label.length).toBeGreaterThan(0)
    }
  })

  it('have no two with the same id', () => {
    const ids = KNOWN_LENGTHS.map((k) => k.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('how sure the phone is', () => {
  it('is a percentage', () => {
    expect(confidencePercent(1)).toBe(100)
    expect(confidencePercent(0)).toBe(0)
    expect(confidencePercent(0.456)).toBe(46)
  })

  it('keeps it inside the range', () => {
    expect(confidencePercent(2)).toBe(100)
    expect(confidencePercent(-1)).toBe(0)
    expect(confidencePercent(Number.NaN)).toBe(0)
  })
})
