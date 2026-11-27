import type { Point } from '@/engine/layout'

export type { Point }

/**
 * The geometry the renderer needs.
 *
 * All of it is pure, so it can be tested without a canvas. The drawing
 * modules use it; none of them hold any state of their own.
 */

/** A point in three dimensions, in millimetres. */
export interface Point3 {
  x: number
  y: number
  z: number
}

/**
 * How a room is fitted onto a sheet.
 *
 * The scale is in pixels per millimetre.
 */
export interface Fit {
  scale: number
  offsetX: number
  offsetY: number
  /** The size of the drawing that was asked for, in pixels. */
  width: number
  height: number
}

/**
 * Fit a rectangle into a space, with a margin.
 *
 * The room keeps its shape: the scale is whichever of the two is tighter, so
 * a long thin room is not stretched to fill.
 */
export function fitRect(
  widthMm: number,
  heightMm: number,
  targetWidth: number,
  targetHeight: number,
  margin = 24,
  reserveBottom = 0,
): Fit {
  const usableW = Math.max(1, targetWidth - margin * 2)
  const usableH = Math.max(1, targetHeight - margin * 2 - reserveBottom)
  const scale = Math.min(usableW / Math.max(1, widthMm), usableH / Math.max(1, heightMm))
  return {
    scale,
    offsetX: margin + (usableW - widthMm * scale) / 2,
    offsetY: margin + (usableH - heightMm * scale) / 2,
    width: targetWidth,
    height: targetHeight,
  }
}

/** A point in millimetres, turned into pixels. */
export function toPixels(fit: Fit, xMm: number, yMm: number): Point {
  return { x: fit.offsetX + xMm * fit.scale, y: fit.offsetY + yMm * fit.scale }
}

// ---------------------------------------------------------------- the camera

/**
 * A pinhole camera.
 *
 * The eye is in millimetres, and the field of view is the angle it takes in
 * from top to bottom. Everything the room view draws goes through it.
 */
export interface Camera {
  eye: Point3
  target: Point3
  up: Point3
  /** The vertical field of view, in radians. */
  fov: number
  width: number
  height: number
}

/**
 * The camera that stands in the doorway and looks into the room.
 *
 * It is a pure function of the size of the room, so it can be reasoned about
 * without drawing anything.
 */
export function doorwayCamera(
  lengthMm: number,
  widthMm: number,
  heightMm: number,
  width: number,
  height: number,
): Camera {
  const H = Math.max(1, heightMm)
  // Far enough back that the floor does not loom, and not so far that the
  // room looks small.
  const back = Math.max(900, Math.min(lengthMm, widthMm))
  const eyeHeight = H * 0.52
  return {
    eye: { x: lengthMm / 2, y: -back, z: eyeHeight },
    target: { x: lengthMm / 2, y: widthMm * 0.5, z: H * 0.32 },
    up: { x: 0, y: 0, z: 1 },
    fov: (62 * Math.PI) / 180,
    width,
    height,
  }
}

function subtract(a: Point3, b: Point3): Point3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function cross(a: Point3, b: Point3): Point3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

function normalise(v: Point3): Point3 {
  const length = Math.hypot(v.x, v.y, v.z) || 1
  return { x: v.x / length, y: v.y / length, z: v.z / length }
}

function dot(a: Point3, b: Point3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

/**
 * Where a point in the room lands on the screen.
 *
 * Points behind the eye are pushed far away rather than thrown away, so the
 * drawing code does not have to think about it.
 */
export function project(camera: Camera, p: Point3): Point {
  const forward = normalise(subtract(camera.target, camera.eye))
  const right = normalise(cross(forward, camera.up))
  const trueUp = cross(right, forward)

  const relative = subtract(p, camera.eye)
  const x = dot(relative, right)
  const y = dot(relative, trueUp)
  const z = dot(relative, forward)

  const f = 1 / Math.tan(camera.fov / 2)
  const scale = (camera.height / 2) * f
  const depth = z < 1 ? 1 : z

  return {
    x: camera.width / 2 + (x / depth) * scale,
    y: camera.height / 2 - (y / depth) * scale,
  }
}

// ---------------------------------------------------------------- the homography

/**
 * A projective map, held as nine numbers in row order.
 */
export type Homography = number[]

/**
 * Find the map that takes one quadrilateral onto another.
 *
 * Four points and their four partners give eight equations and eight
 * unknowns, which is a linear system. It is solved here rather than pulled in
 * as a library because it is thirty lines and it is the whole of what the
 * renderer needs.
 */
export function homographyFromQuads(src: Point[], dst: Point[]): Homography {
  // Each pair of points gives two rows of the system.
  const rows: number[][] = []
  const values: number[] = []

  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i]
    const { x: u, y: v } = dst[i]

    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    values.push(u)
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    values.push(v)
  }

  const solution = solveLinearSystem(rows, values)
  // The last number is fixed at one, because a map is only known up to scale.
  return [...solution, 1]
}

/** Apply a map to a point. */
export function applyHomography(h: Homography, p: Point): Point {
  const w = h[6] * p.x + h[7] * p.y + h[8]
  const divisor = w === 0 ? 1 : w
  return {
    x: (h[0] * p.x + h[1] * p.y + h[2]) / divisor,
    y: (h[3] * p.x + h[4] * p.y + h[5]) / divisor,
  }
}

/**
 * Solve a system of linear equations by Gaussian elimination.
 *
 * The matrix is small and square, and it is nearly always well behaved.
 */
export function solveLinearSystem(matrix: number[][], values: number[]): number[] {
  const n = values.length
  const a = matrix.map((row, i) => [...row, values[i]])

  for (let column = 0; column < n; column++) {
    // Find the biggest number in this column, so the arithmetic stays steady.
    let pivot = column
    for (let row = column + 1; row < n; row++) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row
    }
    if (Math.abs(a[pivot][column]) < 1e-12) continue
    ;[a[column], a[pivot]] = [a[pivot], a[column]]

    const lead = a[column][column]
    for (let k = column; k <= n; k++) a[column][k] /= lead

    for (let row = 0; row < n; row++) {
      if (row === column) continue
      const factor = a[row][column]
      if (factor === 0) continue
      for (let k = column; k <= n; k++) a[row][k] -= factor * a[column][k]
    }
  }

  return a.map((row, i) => row[n] ?? (i < n ? 0 : 0)).slice(0, n)
}

/**
 * The affine map that takes one triangle onto another.
 *
 * This is what each cell of a warped picture is drawn with.
 */
export interface Affine {
  a: number
  b: number
  c: number
  d: number
  e: number
  f: number
}

/** The affine map that takes the triangle s onto the triangle dest. */
export function affineFromTriangles(s: Point[], dest: Point[]): Affine {
  const x1 = s[1].x - s[0].x
  const y1 = s[1].y - s[0].y
  const x2 = s[2].x - s[0].x
  const y2 = s[2].y - s[0].y

  const determinant = x1 * y2 - x2 * y1
  if (Math.abs(determinant) < 1e-12) {
    return { a: 1, b: 0, c: 0, d: 1, e: dest[0].x - s[0].x, f: dest[0].y - s[0].y }
  }

  const u1 = dest[1].x - dest[0].x
  const v1 = dest[1].y - dest[0].y
  const u2 = dest[2].x - dest[0].x
  const v2 = dest[2].y - dest[0].y

  // The map takes the corner onto the corner, the first point onto the
  // second and the third onto the fourth.
  const a = (u1 * y2 - u2 * y1) / determinant
  const c = (x1 * u2 - x2 * u1) / determinant
  const b = (u1 * x2 - u2 * x1) / determinant
  const d = (x1 * v2 - x2 * v1) / determinant

  return {
    a,
    b,
    c,
    d,
    e: dest[0].x - (a * s[0].x + c * s[0].y),
    f: dest[0].y - (b * s[0].x + d * s[0].y),
  }
}

/**
 * The corners of one cell of a grid over a rectangle.
 */
export function cellCorners(
  rect: { xMm: number; yMm: number; widthMm: number; heightMm: number },
  column: number,
  row: number,
  columns: number,
  rows: number,
): Point[] {
  const w = rect.widthMm / columns
  const h = rect.heightMm / rows
  const x = rect.xMm + column * w
  const y = rect.yMm + row * h
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ]
}

/**
 * The corners of a tile, turned about its own middle.
 */
export function tileCorners(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  rotationDeg: number,
): Point[] {
  const corners: Point[] = [
    { x: xMm, y: yMm },
    { x: xMm + widthMm, y: yMm },
    { x: xMm + widthMm, y: yMm + heightMm },
    { x: xMm, y: yMm + heightMm },
  ]
  if (!rotationDeg) return corners

  const cx = xMm + widthMm / 2
  const cy = yMm + heightMm / 2
  const rad = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return corners.map((p) => {
    const dx = p.x - cx
    const dy = p.y - cy
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos }
  })
}

/**
 * The colour of a cut tile, given the accent colour.
 */
export function cutTileColour(accent: string, alpha = 0.35): string {
  return withAlpha(accent, alpha)
}

/** A hex colour with an alpha added. */
export function withAlpha(hex: string, alpha: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

/** A hex colour turned into red, green and blue. */
export function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return [r, g, b]
  }
  if (clean.length !== 6) return null
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null
  return [r, g, b]
}
