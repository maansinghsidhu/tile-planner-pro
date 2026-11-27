import { describe, expect, it } from 'vitest'
import { PRICE_BOOK, priceFor, priceIdForMaterial, pricesInGroup } from './prices'

describe('the price guide', () => {
  it('gives every entry a source and a date', () => {
    for (const entry of PRICE_BOOK) {
      expect(entry.id.length).toBeGreaterThan(0)
      expect(entry.label.length).toBeGreaterThan(0)
      expect(entry.unit.length).toBeGreaterThan(0)
      expect(entry.source.length).toBeGreaterThan(0)
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(entry.low).toBeGreaterThan(0)
      expect(entry.high).toBeGreaterThanOrEqual(entry.low)
    }
  })

  it('marks the entries with no published source as estimates', () => {
    const estimated = PRICE_BOOK.filter((e) => e.estimated)
    expect(estimated.length).toBeGreaterThan(0)
    for (const entry of estimated) {
      expect(entry.source).toContain('no published source')
    }
  })

  it('has no two entries with the same id', () => {
    const ids = PRICE_BOOK.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('finds one entry', () => {
    expect(priceFor('tile.porcelain')?.group).toBe('Tile')
    expect(priceFor('nothing.here')).toBeUndefined()
  })

  it('groups the entries', () => {
    expect(pricesInGroup('Grout').length).toBeGreaterThan(0)
    expect(pricesInGroup('Nothing').length).toBe(0)
  })
})

describe('what prices a tile', () => {
  it('goes by the material', () => {
    expect(priceIdForMaterial('ceramic', 304.8)).toBe('tile.ceramic')
    expect(priceIdForMaterial('porcelain', 304.8)).toBe('tile.porcelain')
    expect(priceIdForMaterial('stone', 304.8)).toBe('tile.stone')
    expect(priceIdForMaterial('glass', 304.8)).toBe('tile.glass')
    expect(priceIdForMaterial('mosaic', 152.4)).toBe('tile.glass')
    expect(priceIdForMaterial('vinyl', 304.8)).toBe('tile.vinyl')
  })

  it('prices a big tile as a big tile', () => {
    // A large format porcelain is not the same money as a small one.
    expect(priceIdForMaterial('porcelain', 609.6)).toBe('tile.largeformat')
    expect(priceIdForMaterial('porcelain', 304.8)).not.toBe('tile.largeformat')
  })

  it('falls back to porcelain for a material it does not know', () => {
    expect(priceIdForMaterial('unobtainium', 304.8)).toBe('tile.porcelain')
  })
})
