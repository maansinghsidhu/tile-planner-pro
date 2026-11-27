import { describe, expect, it } from 'vitest'
import {
  clipPolygon,
  clipTile,
  intersectRects,
  makePlacement,
  planCuts,
  polygonAreaSqm,
  polygonBounds,
  rectAreaSqm,
  rectCorners,
  rectInside,
  rotatePoints,
  type Point,
} from './layout'
import type { CutPiece, Cutout, Rect } from './types'

const room: Rect = { xMm: 0, yMm: 0, widthMm: 1000, heightMm: 1000 }

describe('intersectRects', () => {
  it('finds the overlap of two rectangles', () => {
    const overlap = intersectRects(
      { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 },
      { xMm: 50, yMm: 50, widthMm: 100, heightMm: 100 },
    )
    expect(overlap).toEqual({ xMm: 50, yMm: 50, widthMm: 50, heightMm: 50 })
  })

  it('returns nothing when the rectangles do not meet', () => {
    expect(
      intersectRects(
        { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 },
        { xMm: 200, yMm: 0, widthMm: 100, heightMm: 100 },
      ),
    ).toBeNull()
  })

  it('returns nothing when they only touch', () => {
    expect(
      intersectRects(
        { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 },
        { xMm: 100, yMm: 0, widthMm: 100, heightMm: 100 },
      ),
    ).toBeNull()
  })
})

describe('rectInside', () => {
  it('knows a smaller rectangle is inside a bigger one', () => {
    const big = { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 }
    const small = { xMm: 10, yMm: 10, widthMm: 50, heightMm: 50 }
    expect(rectInside(small, big)).toBe(true)
    expect(rectInside(big, small)).toBe(false)
  })

  it('does not say a kept piece contains the whole tile', () => {
    // This is the test that was the wrong way round. The kept piece is
    // always inside the tile, so asking that way says every tile is whole.
    const tile = { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 }
    const kept = { xMm: 0, yMm: 0, widthMm: 50, heightMm: 100 }
    expect(rectInside(kept, tile)).toBe(true)
    expect(rectInside(tile, kept)).toBe(false)
  })
})

describe('clipTile', () => {
  it('keeps a tile that is wholly inside the room', () => {
    const tile = { xMm: 100, yMm: 100, widthMm: 200, heightMm: 200 }
    const { kept, offcut } = clipTile(room, tile, [])
    expect(kept).toEqual({ xMm: 100, yMm: 100, widthMm: 200, heightMm: 200 })
    expect(offcut).toBeNull()
  })

  it('cuts a tile that runs over the wall and keeps the offcut', () => {
    const tile = { xMm: 900, yMm: 100, widthMm: 200, heightMm: 200 }
    const { kept, offcut } = clipTile(room, tile, [])
    expect(kept).toEqual({ xMm: 900, yMm: 100, widthMm: 100, heightMm: 200 })
    expect(offcut).not.toBeNull()
    expect(offcut?.widthMm).toBeCloseTo(100, 6)
  })

  it('throws a tile away that is outside the room', () => {
    const tile = { xMm: 1200, yMm: 100, widthMm: 200, heightMm: 200 }
    expect(clipTile(room, tile, []).kept).toBeNull()
  })

  it('takes a hole out of a tile', () => {
    const tile = { xMm: 100, yMm: 100, widthMm: 400, heightMm: 400 }
    const hole: Cutout = { id: 'h', name: 'Door', xMm: 200, yMm: 200, widthMm: 100, heightMm: 100 }
    const { kept } = clipTile(room, tile, [hole])
    expect(kept).not.toBeNull()
    // The hole is gone, so the area that is left is smaller than the tile.
    expect(rectAreaSqm(kept!)).toBeLessThan(rectAreaSqm(tile))
    // And what is left does not cover the hole.
    const overlap = intersectRects(kept!, {
      xMm: hole.xMm,
      yMm: hole.yMm,
      widthMm: hole.widthMm,
      heightMm: hole.heightMm,
    })
    expect(overlap).toBeNull()
  })
})

describe('makePlacement', () => {
  it('calls a tile whole when all of it is kept', () => {
    const tile = { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 }
    const placement = makePlacement(tile, tile, null, 'cross')
    expect(placement.cut).toBe(false)
  })

  it('calls a tile cut when only part of it is kept', () => {
    const tile = { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 }
    const kept = { xMm: 0, yMm: 0, widthMm: 60, heightMm: 100 }
    const placement = makePlacement(tile, kept, null, 'end')
    expect(placement.cut).toBe(true)
    expect(placement.edge).toBe('end')
    expect(placement.keptWidthMm).toBe(60)
  })
})

describe('planCuts', () => {
  const cut = (w: number, h: number): CutPiece => ({
    areaId: 'a',
    widthMm: w,
    heightMm: h,
    edge: 'end',
  })

  it('needs one tile for every cut when there are no offcuts', () => {
    const plan = planCuts([cut(50, 100), cut(60, 100)], [
      { widthMm: 0, heightMm: 0 },
      { widthMm: 0, heightMm: 0 },
    ])
    expect(plan.tilesNeeded).toBe(2)
    expect(plan.reused).toBe(0)
  })

  it('uses an offcut when it is big enough', () => {
    const plan = planCuts([cut(50, 100), cut(60, 100)], [
      { widthMm: 70, heightMm: 100 },
      { widthMm: 0, heightMm: 0 },
    ])
    expect(plan.reused).toBe(1)
    expect(plan.tilesNeeded).toBe(1)
  })

  it('never uses a cut for its own offcut', () => {
    // One cut of 60 by 100 with an offcut of 60 by 100 would fit itself, but
    // that offcut is the piece that was already cut off this tile.
    const plan = planCuts([cut(60, 100)], [{ widthMm: 60, heightMm: 100 }])
    expect(plan.reused).toBe(0)
    expect(plan.tilesNeeded).toBe(1)
  })

  it('does not use an offcut that is too narrow', () => {
    const plan = planCuts([cut(60, 100)], [{ widthMm: 59, heightMm: 100 }])
    expect(plan.reused).toBe(0)
  })

  it('does not use an offcut that is too short', () => {
    const plan = planCuts([cut(60, 100)], [{ widthMm: 100, heightMm: 99 }])
    expect(plan.reused).toBe(0)
  })

  it('has nothing to do with no cuts', () => {
    expect(planCuts([], [])).toEqual({ tilesNeeded: 0, reused: 0 })
  })
})

describe('polygons', () => {
  it('measures a square', () => {
    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ]
    expect(polygonAreaSqm(square)).toBeCloseTo(0.01, 12)
  })

  it('clips a square against a smaller square', () => {
    const subject: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ]
    const clip: Point[] = [
      { x: 50, y: 50 },
      { x: 150, y: 50 },
      { x: 150, y: 150 },
      { x: 50, y: 150 },
    ]
    const clipped = clipPolygon(subject, clip)
    expect(polygonAreaSqm(clipped)).toBeCloseTo(0.0025, 12)
  })

  it('clips everything away when the shapes do not meet', () => {
    const subject: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]
    const clip: Point[] = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 200 },
      { x: 100, y: 200 },
    ]
    expect(clipPolygon(subject, clip).length).toBeLessThan(3)
  })

  it('finds the bounds of a shape', () => {
    const bounds = polygonBounds([
      { x: 10, y: 20 },
      { x: 40, y: 20 },
      { x: 40, y: 60 },
    ])
    expect(bounds).toEqual({ xMm: 10, yMm: 20, widthMm: 30, heightMm: 40 })
  })

  it('turns a rectangle into its corners', () => {
    expect(rectCorners({ xMm: 0, yMm: 0, widthMm: 10, heightMm: 20 })).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 20 },
      { x: 0, y: 20 },
    ])
  })

  it('turns a shape on its corner', () => {
    const turned = rotatePoints(
      [
        { x: 10, y: 0 },
        { x: 10, y: 0 },
      ],
      90,
      { x: 0, y: 0 },
    )
    expect(turned[0].x).toBeCloseTo(0, 6)
    expect(turned[0].y).toBeCloseTo(10, 6)
  })
})
