import { describe, expect, it } from 'vitest'
import {
  fbm,
  hash2,
  mixColour,
  periodicFbm,
  periodicRidged,
  periodicValueNoise,
  periodicWarped,
  randomFrom,
  ridged,
  valueNoise,
  warped,
} from './noise'

describe('the hash', () => {
  it('gives the same number for the same place', () => {
    expect(hash2(3, 7, 11)).toBe(hash2(3, 7, 11))
    expect(hash2(3, 7, 11)).not.toBe(hash2(7, 3, 11))
  })

  it('stays between zero and one', () => {
    for (let i = 0; i < 200; i++) {
      const v = hash2(i, i * 3, 5)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })
})

describe('value noise', () => {
  it('stays between zero and one', () => {
    for (let i = 0; i < 100; i++) {
      const v = valueNoise(i * 0.37, i * 0.71, 3)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })

  it('is the same at the same place', () => {
    expect(valueNoise(1.25, 2.5, 9)).toBe(valueNoise(1.25, 2.5, 9))
  })

  it('is continuous, so there are no jumps', () => {
    // The point just either side of a grid line is very nearly the same.
    const before = valueNoise(2 - 0.001, 1.5, 4)
    const after = valueNoise(2 + 0.001, 1.5, 4)
    expect(Math.abs(before - after)).toBeLessThan(0.02)
  })
})

describe('fractal noise', () => {
  it('stays between zero and one', () => {
    for (let i = 0; i < 100; i++) {
      const v = fbm(i * 0.21, i * 0.43, 7, 4)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })

  it('is the same at the same place', () => {
    expect(fbm(1.5, 2.5, 7, 4)).toBe(fbm(1.5, 2.5, 7, 4))
  })
})

describe('ridged noise', () => {
  it('stays between zero and one', () => {
    for (let i = 0; i < 100; i++) {
      const v = ridged(i * 0.31, i * 0.17, 13, 4)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })
})

describe('warped noise', () => {
  it('stays between zero and one', () => {
    for (let i = 0; i < 100; i++) {
      const v = warped(i * 0.13, i * 0.29, 17, 1.2, 4)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })
})

describe('periodic noise', () => {
  it('is the same at the start and the end, which is what makes a tile seamless', () => {
    // This is the whole point of it. If the left edge and the right edge of
    // the picture do not match, the floor has a line down it.
    for (let i = 0; i < 40; i++) {
      const y = i * 0.37
      expect(periodicValueNoise(0, y, 5, 8, 8)).toBeCloseTo(
        periodicValueNoise(8, y, 5, 8, 8),
        10,
      )
      expect(periodicValueNoise(i * 0.41, 0, 5, 8, 8)).toBeCloseTo(
        periodicValueNoise(i * 0.41, 8, 5, 8, 8),
        10,
      )
    }
  })

  it('wraps the fractal noise too', () => {
    expect(periodicFbm(1.3, 2.7, 21, 4, 4, 4)).toBeCloseTo(
      periodicFbm(5.3, 2.7, 21, 4, 4, 4),
      10,
    )
  })

  it('wraps the ridged noise too', () => {
    expect(periodicRidged(1.3, 2.7, 23, 4, 4, 4)).toBeCloseTo(
      periodicRidged(5.3, 2.7, 23, 4, 4, 4),
      10,
    )
  })

  it('wraps the warped noise too', () => {
    expect(periodicWarped(1.3, 2.7, 25, 4, 4, 1.2, 4)).toBeCloseTo(
      periodicWarped(5.3, 2.7, 25, 4, 4, 1.2, 4),
      10,
    )
  })

  it('is not the same at every place', () => {
    expect(periodicFbm(1.3, 2.7, 21, 4, 4, 4)).not.toBeCloseTo(
      periodicFbm(2.1, 3.9, 21, 4, 4, 4),
      6,
    )
  })
})

describe('the helpers', () => {
  it('gives a number between zero and one from a seed', () => {
    const v = randomFrom(42)
    expect(v).toBeGreaterThanOrEqual(0)
    expect(v).toBeLessThanOrEqual(1)
    expect(randomFrom(42)).toBe(randomFrom(42))
  })

  it('mixes two colours', () => {
    expect(mixColour([0, 0, 0], [255, 255, 255], 0)).toEqual([0, 0, 0])
    expect(mixColour([0, 0, 0], [255, 255, 255], 1)).toEqual([255, 255, 255])
    expect(mixColour([0, 0, 0], [255, 255, 255], 0.5)).toEqual([128, 128, 128])
  })

  it('keeps a mixed colour inside its range', () => {
    expect(mixColour([0, 0, 0], [255, 255, 255], -1)).toEqual([0, 0, 0])
    expect(mixColour([0, 0, 0], [255, 255, 255], 2)).toEqual([255, 255, 255])
  })
})
