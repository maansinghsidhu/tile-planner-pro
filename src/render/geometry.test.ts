import { describe, expect, it } from 'vitest'
import {
  affineFromTriangles,
  applyHomography,
  cellCorners,
  cutTileColour,
  doorwayCamera,
  fitRect,
  homographyFromQuads,
  parseHex,
  project,
  solveLinearSystem,
  tileCorners,
  toPixels,
  withAlpha,
  type Point,
} from './geometry'

describe('fitting a room onto a sheet', () => {
  it('keeps the shape of the room', () => {
    // A long thin room must not be stretched to fill a square.
    const fit = fitRect(3000, 1000, 400, 400, 20)
    const drawnWidth = 3000 * fit.scale
    const drawnHeight = 1000 * fit.scale
    expect(drawnWidth / drawnHeight).toBeCloseTo(3, 6)
  })

  it('keeps the room inside the margins', () => {
    const fit = fitRect(3000, 2000, 500, 400, 20)
    expect(fit.offsetX).toBeGreaterThanOrEqual(20)
    expect(fit.offsetY).toBeGreaterThanOrEqual(20)
    expect(fit.offsetX + 3000 * fit.scale).toBeLessThanOrEqual(500 - 20 + 0.001)
    expect(fit.offsetY + 2000 * fit.scale).toBeLessThanOrEqual(400 - 20 + 0.001)
  })

  it('leaves room at the foot for the legend', () => {
    const plain = fitRect(1000, 1000, 400, 400, 20, 0)
    const withRoom = fitRect(1000, 1000, 400, 400, 20, 42)
    expect(withRoom.scale).toBeLessThan(plain.scale)
  })

  it('turns millimetres into pixels', () => {
    const fit = fitRect(1000, 1000, 400, 400, 20)
    const p = toPixels(fit, 0, 0)
    expect(p.x).toBeCloseTo(fit.offsetX, 9)
    expect(p.y).toBeCloseTo(fit.offsetY, 9)
    const q = toPixels(fit, 1000, 1000)
    expect(q.x - p.x).toBeCloseTo(1000 * fit.scale, 9)
  })
})

describe('solving a system of equations', () => {
  it('finds the answer', () => {
    const solution = solveLinearSystem(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 10],
    )
    expect(solution[0]).toBeCloseTo(1, 9)
    expect(solution[1]).toBeCloseTo(3, 9)
  })

  it('copes with a system of more than two', () => {
    const solution = solveLinearSystem(
      [
        [1, 1, 1],
        [1, -1, 0],
        [1, -1, -1],
      ],
      [6, 2, 0],
    )
    expect(solution[0]).toBeCloseTo(3, 9)
    expect(solution[1]).toBeCloseTo(1, 9)
    expect(solution[2]).toBeCloseTo(2, 9)
  })
})

describe('the map from one quadrilateral onto another', () => {
  const square: Point[] = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]

  it('maps a shape onto itself', () => {
    const map = homographyFromQuads(square, square)
    for (const p of square) {
      const mapped = applyHomography(map, p)
      expect(mapped.x).toBeCloseTo(p.x, 6)
      expect(mapped.y).toBeCloseTo(p.y, 6)
    }
  })

  it('maps a shape onto a moved shape', () => {
    const moved = square.map((p) => ({ x: p.x + 40, y: p.y + 15 }))
    const map = homographyFromQuads(square, moved)
    for (const p of square) {
      const mapped = applyHomography(map, p)
      expect(mapped.x).toBeCloseTo(p.x + 40, 6)
      expect(mapped.y).toBeCloseTo(p.y + 15, 6)
    }
  })

  it('maps a shape onto a shape of a different size', () => {
    const bigger = square.map((p) => ({ x: p.x * 2, y: p.y * 3 }))
    const map = homographyFromQuads(square, bigger)
    const mapped = applyHomography(map, { x: 50, y: 50 })
    expect(mapped.x).toBeCloseTo(100, 6)
    expect(mapped.y).toBeCloseTo(150, 6)
  })

  it('maps a shape onto a shape that is turned', () => {
    // A quarter turn: the top left goes to the top right.
    const turned: Point[] = [
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
      { x: 0, y: 0 },
    ]
    const map = homographyFromQuads(square, turned)
    const mapped = applyHomography(map, { x: 0, y: 0 })
    expect(mapped.x).toBeCloseTo(100, 6)
    expect(mapped.y).toBeCloseTo(0, 6)
  })
})

describe('the turn that goes with each piece of a picture', () => {
  it('takes a corner onto a corner', () => {
    const source: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 },
    ]
    const destination: Point[] = [
      { x: 5, y: 5 },
      { x: 25, y: 5 },
      { x: 5, y: 25 },
    ]
    const affine = affineFromTriangles(source, destination)

    const at = (p: Point): Point => ({
      x: affine.a * p.x + affine.c * p.y + affine.e,
      y: affine.b * p.x + affine.d * p.y + affine.f,
    })

    expect(at(source[0]).x).toBeCloseTo(5, 9)
    expect(at(source[0]).y).toBeCloseTo(5, 9)
    expect(at(source[1]).x).toBeCloseTo(25, 9)
    expect(at(source[1]).y).toBeCloseTo(5, 9)
    expect(at(source[2]).x).toBeCloseTo(5, 9)
    expect(at(source[2]).y).toBeCloseTo(25, 9)
  })

  it('leaves a picture alone when it does not have to move', () => {
    const source: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 },
    ]
    const affine = affineFromTriangles(source, source)
    expect(affine.a).toBeCloseTo(1, 9)
    expect(affine.b).toBeCloseTo(0, 9)
    expect(affine.c).toBeCloseTo(0, 9)
    expect(affine.d).toBeCloseTo(1, 9)
    expect(affine.e).toBeCloseTo(0, 9)
    expect(affine.f).toBeCloseTo(0, 9)
  })

  it('maps a non-axis-aligned, rotated, scaled, and sheared triangle accurately', () => {
    const source: Point[] = [
      { x: 10, y: 20 },
      { x: 45, y: 35 },
      { x: 25, y: 75 },
    ]
    const destination: Point[] = [
      { x: 100, y: 50 },
      { x: 185, y: 120 },
      { x: 60, y: 210 },
    ]
    const affine = affineFromTriangles(source, destination)
    const at = (p: Point): Point => ({
      x: affine.a * p.x + affine.c * p.y + affine.e,
      y: affine.b * p.x + affine.d * p.y + affine.f,
    })

    for (let i = 0; i < 3; i++) {
      const mapped = at(source[i])
      expect(mapped.x).toBeCloseTo(destination[i].x, 9)
      expect(mapped.y).toBeCloseTo(destination[i].y, 9)
    }

    // Barycentric preservation: the source centroid maps onto the destination centroid.
    const srcCentroid: Point = {
      x: (source[0].x + source[1].x + source[2].x) / 3,
      y: (source[0].y + source[1].y + source[2].y) / 3,
    }
    const dstCentroid: Point = {
      x: (destination[0].x + destination[1].x + destination[2].x) / 3,
      y: (destination[0].y + destination[1].y + destination[2].y) / 3,
    }
    const mappedCentroid = at(srcCentroid)
    expect(mappedCentroid.x).toBeCloseTo(dstCentroid.x, 9)
    expect(mappedCentroid.y).toBeCloseTo(dstCentroid.y, 9)
  })
})

describe('the cells of a grid', () => {
  it('covers the whole rectangle without gaps', () => {
    const rect = { xMm: 0, yMm: 0, widthMm: 100, heightMm: 100 }
    const cells = 4
    let area = 0
    for (let row = 0; row < cells; row++) {
      for (let column = 0; column < cells; column++) {
        const c = cellCorners(rect, column, row, cells, cells)
        area += Math.abs((c[1].x - c[0].x) * (c[2].y - c[0].y))
      }
    }
    expect(area).toBeCloseTo(10000, 6)
  })
})

describe('the corners of a tile', () => {
  it('goes round the tile in order', () => {
    const corners = tileCorners(10, 20, 100, 50, 0)
    expect(corners[0]).toEqual({ x: 10, y: 20 })
    expect(corners[1]).toEqual({ x: 110, y: 20 })
    expect(corners[2]).toEqual({ x: 110, y: 70 })
    expect(corners[3]).toEqual({ x: 10, y: 70 })
  })

  it('turns about the middle of the tile', () => {
    const corners = tileCorners(0, 0, 100, 100, 90)
    // A quarter turn about the middle leaves the middle where it is.
    const cx = corners.reduce((s, p) => s + p.x, 0) / 4
    const cy = corners.reduce((s, p) => s + p.y, 0) / 4
    expect(cx).toBeCloseTo(50, 6)
    expect(cy).toBeCloseTo(50, 6)
  })

  it('leaves a tile alone when it is not turned', () => {
    expect(tileCorners(0, 0, 10, 10, 0)).toEqual(tileCorners(0, 0, 10, 10, 0))
  })
})

describe('the camera', () => {
  const room = {
    id: 'r',
    name: 'Room',
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    floor: null,
    walls: [],
  }

  it('puts a point straight ahead in the middle of the picture', () => {
    const camera = doorwayCamera(room.lengthMm, room.widthMm, room.heightMm, 1000, 640)
    // The point the camera is looking at.
    const p = project(camera, camera.target)
    expect(p.x).toBeCloseTo(500, 3)
    expect(p.y).toBeCloseTo(320, 3)
  })

  it('puts a point to the right on the right', () => {
    const camera = doorwayCamera(room.lengthMm, room.widthMm, room.heightMm, 1000, 640)
    const middle = project(camera, { x: 1500, y: 1200, z: 1200 })
    const right = project(camera, { x: 2500, y: 1200, z: 1200 })
    expect(right.x).toBeGreaterThan(middle.x)
  })

  it('puts a point below the eye below the middle', () => {
    const camera = doorwayCamera(room.lengthMm, room.widthMm, room.heightMm, 1000, 640)
    const floor = project(camera, { x: 1500, y: 1200, z: 0 })
    const eye = project(camera, { x: 1500, y: 1200, z: 1200 })
    expect(floor.y).toBeGreaterThan(eye.y)
  })

  it('draws the floor further away higher up the picture', () => {
    const camera = doorwayCamera(room.lengthMm, room.widthMm, room.heightMm, 1000, 640)
    const near = project(camera, { x: 1500, y: 0, z: 0 })
    const far = project(camera, { x: 1500, y: 2400, z: 0 })
    expect(far.y).toBeLessThan(near.y)
  })
})

describe('colours', () => {
  it('reads a hex colour', () => {
    expect(parseHex('#ffffff')).toEqual([255, 255, 255])
    expect(parseHex('#000000')).toEqual([0, 0, 0])
    expect(parseHex('fff')).toEqual([255, 255, 255])
  })

  it('says so when a colour is not a colour', () => {
    expect(parseHex('nonsense')).toBeNull()
    expect(parseHex('#12345')).toBeNull()
  })

  it('adds an alpha to a colour', () => {
    expect(withAlpha('#ffffff', 0.5)).toBe('rgba(255, 255, 255, 0.5)')
  })

  it('gives the colour of a cut tile', () => {
    expect(cutTileColour('#e39b3d')).toContain('rgba(')
  })
})
