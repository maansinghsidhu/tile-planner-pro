// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The merge logic does not touch Firestore, so the backend adapter is stubbed
// out rather than pulled into the test.
vi.mock('@backend', () => ({
  backend: {
    loadCloudPriceBook: vi.fn(async () => ({})),
    saveCloudPriceBook: vi.fn(async () => {}),
  },
}))

const {
  isValidOverride,
  loadLocalPriceBook,
  mergeOverrides,
  sameOverrides,
  saveLocalPriceBook,
} = await import('@/lib/priceBook')

describe('a price the user set', () => {
  it('has to make sense', () => {
    expect(isValidOverride(1, 2)).toBe(true)
    expect(isValidOverride(0, 0)).toBe(false)
    expect(isValidOverride(2, 1)).toBe(false)
    expect(isValidOverride(-1, 2)).toBe(false)
    expect(isValidOverride(Number.NaN, 2)).toBe(false)
    expect(isValidOverride(1, Number.POSITIVE_INFINITY)).toBe(false)
  })
})

describe('the book on this device', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts empty', () => {
    expect(loadLocalPriceBook()).toEqual({})
  })

  it('keeps what it is given', () => {
    saveLocalPriceBook({ 'tile.porcelain': { low: 3, high: 12, updatedAt: 100 } })
    expect(loadLocalPriceBook()['tile.porcelain'].low).toBe(3)
  })

  it('throws away rubbish on the way in', () => {
    localStorage.setItem(
      'tpp.priceOverrides.v1',
      JSON.stringify({
        good: { low: 1, high: 2, updatedAt: 5 },
        bad: { low: 'x', high: 2 },
        missing: 'not an object',
      }),
    )
    const book = loadLocalPriceBook()
    expect(Object.keys(book)).toEqual(['good'])
  })

  it('copes with the storage being unavailable', () => {
    expect(() => saveLocalPriceBook({ a: { low: 1, high: 2, updatedAt: 1 } })).not.toThrow()
  })
})

describe('two books of prices', () => {
  it('keeps the newest copy of each price', () => {
    const local = { 'tile.porcelain': { low: 1, high: 2, updatedAt: 100 } }
    const cloud = { 'tile.porcelain': { low: 3, high: 4, updatedAt: 200 } }
    const merged = mergeOverrides(local, cloud)
    expect(merged['tile.porcelain'].low).toBe(3)
  })

  it('keeps the device copy when it is the newer one', () => {
    const local = { 'tile.porcelain': { low: 1, high: 2, updatedAt: 300 } }
    const cloud = { 'tile.porcelain': { low: 3, high: 4, updatedAt: 200 } }
    const merged = mergeOverrides(local, cloud)
    expect(merged['tile.porcelain'].low).toBe(1)
  })

  it('keeps prices that are only in one of them', () => {
    const local = { a: { low: 1, high: 2, updatedAt: 100 } }
    const cloud = { b: { low: 3, high: 4, updatedAt: 100 } }
    const merged = mergeOverrides(local, cloud)
    expect(Object.keys(merged).sort()).toEqual(['a', 'b'])
  })
})

describe('knowing two books are the same', () => {
  it('says so when they are', () => {
    const book = { a: { low: 1, high: 2, updatedAt: 100 } }
    expect(sameOverrides(book, { ...book })).toBe(true)
  })

  it('says no when they are not', () => {
    const a = { a: { low: 1, high: 2, updatedAt: 100 } }
    const b = { a: { low: 1, high: 2, updatedAt: 101 } }
    expect(sameOverrides(a, b)).toBe(false)
    expect(sameOverrides(a, { a: { low: 9, high: 2, updatedAt: 100 } })).toBe(false)
    expect(sameOverrides(a, {})).toBe(false)
  })
})
