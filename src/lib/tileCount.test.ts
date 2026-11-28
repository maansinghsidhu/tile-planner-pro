import { describe, expect, it } from 'vitest'
import { countTiles, tilesAcross, type ImagePixels } from './tileCount'

/**
 * A picture of a tiled wall.
 *
 * Light tiles with dark grout lines down them, evenly spaced, which is what
 * a tiled wall looks like.
 */
function tiledWall(width: number, height: number, spacing: number): ImagePixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const onLine = x % spacing === 0
      const v = onLine ? 70 : 225
      data[i] = v
      data[i + 1] = v - 4
      data[i + 2] = v - 10
      data[i + 3] = 255
    }
  }
  return { width, height, data }
}

/** A picture of nothing much: a flat wall. */
function flatWall(width: number, height: number): ImagePixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 214
    data[i * 4 + 1] = 212
    data[i * 4 + 2] = 206
    data[i * 4 + 3] = 255
  }
  return { width, height, data }
}

describe('counting the tiles in a photo', () => {
  it('finds the grout lines', () => {
    const count = countTiles(tiledWall(320, 240, 40))
    // Sixteen lines would fit; the one at the very edge is not seen.
    expect(count.lines).toBe(7)
    expect(count.confidence).toBeGreaterThan(0.95)
  })

  it('works out how far apart they are', () => {
    expect(countTiles(tiledWall(320, 240, 40)).spacingPx).toBeCloseTo(40, 1)
    expect(countTiles(tiledWall(320, 240, 20)).spacingPx).toBeCloseTo(20, 1)
    expect(countTiles(tiledWall(320, 240, 77)).spacingPx).toBeCloseTo(77, 1)
  })

  it('is sure when the lines are evenly spaced', () => {
    expect(countTiles(tiledWall(320, 240, 40)).confidence).toBeCloseTo(1, 2)
  })

  it('is not sure when the lines are a mess', () => {
    const data = new Uint8ClampedArray(320 * 240 * 4)
    for (let i = 0; i < 320 * 240; i++) {
      const v = Math.random() < 0.25 ? 60 : 220
      data[i * 4] = v
      data[i * 4 + 1] = v
      data[i * 4 + 2] = v
      data[i * 4 + 3] = 255
    }
    const count = countTiles({ width: 320, height: 240, data })
    expect(count.confidence).toBeLessThan(0.9)
  })

  it('finds nothing in a flat picture', () => {
    const count = countTiles(flatWall(320, 240))
    expect(count.lines).toBe(0)
    expect(count.confidence).toBe(0)
  })

  it('copes with a picture too small to read', () => {
    expect(countTiles({ width: 4, height: 4, data: new Uint8ClampedArray(64) }).lines).toBe(0)
  })
})

describe('how many tiles that is', () => {
  it('is one more than the lines when the wall runs past the frame', () => {
    const count = countTiles(tiledWall(320, 240, 40))
    expect(tilesAcross(count, true)).toBe(count.lines)
    expect(tilesAcross(count, false)).toBe(count.lines + 1)
  })

  it('is nothing when nothing was found', () => {
    expect(tilesAcross({ lines: 0, spacingPx: 0, confidence: 0, edges: [] })).toBe(0)
  })
})
