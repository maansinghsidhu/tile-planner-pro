import type { Area, CutPiece, Cutout, Rect, TilePlacement } from './types'

/**
 * The rectangle an area covers.
 *
 * A floor is the room itself. A wall is as long as the wall and as tall as
 * the wall is, and the room's width is not used.
 */
export function areaRect(area: Area): { lengthMm: number; widthMm: number } {
  if ((area.kind === 'wall' || area.kind === 'backsplash') && area.heightMm && area.heightMm > 0) {
    return { lengthMm: area.lengthMm, widthMm: area.heightMm }
  }
  return { lengthMm: area.lengthMm, widthMm: area.widthMm }
}

/**
 * The geometry the patterns are cut with.
 *
 * A pattern lays tiles over the plane. Each tile is a rectangle. A tile that
 * falls outside the room is not needed; a tile that straddles the edge is
 * cut, and the piece that is kept is what gets laid.
 *
 * Everything here works in millimetres, on the room's own axes. The room
 * starts at (0, 0) and runs to (length, width).
 */

/** A point in the plane, millimetres. */
export interface Point {
  x: number
  y: number
}

/** The overlap of two rectangles, or null when they do not meet. */
export function intersectRects(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a.xMm, b.xMm)
  const y = Math.max(a.yMm, b.yMm)
  const right = Math.min(a.xMm + a.widthMm, b.xMm + b.widthMm)
  const top = Math.min(a.yMm + a.heightMm, b.yMm + b.heightMm)
  if (right <= x || top <= y) return null
  return { xMm: x, yMm: y, widthMm: right - x, heightMm: top - y }
}

/** The area of a rectangle in square metres. */
export function rectAreaSqm(r: Rect): number {
  return (r.widthMm * r.heightMm) / 1e6
}

/** Whether a rectangle is inside another, within a hair. */
export function rectInside(inner: Rect, outer: Rect, epsilon = 0.01): boolean {
  return (
    inner.xMm >= outer.xMm - epsilon &&
    inner.yMm >= outer.yMm - epsilon &&
    inner.xMm + inner.widthMm <= outer.xMm + outer.widthMm + epsilon &&
    inner.yMm + inner.heightMm <= outer.yMm + outer.heightMm + epsilon
  )
}

/**
 * Turn a laid tile into the piece that ends up on the floor.
 *
 * A tile that lands on a doorway is cut twice: once by the wall and once by
 * the opening.
 */
export function clipTile(
  room: Rect,
  tile: Rect,
  cutouts: Cutout[],
): { kept: Rect | null; offcut: Rect | null; edge: CutPiece['edge'] } {
  let kept = intersectRects(room, tile)
  if (!kept) return { kept: null, offcut: null, edge: 'cross' }

  // Which wall the tile ran into.
  let edge: CutPiece['edge'] = 'cross'
  if (tile.xMm < room.xMm - 0.01 || tile.yMm < room.yMm - 0.01) edge = 'start'
  else if (tile.xMm + tile.widthMm > room.xMm + room.widthMm + 0.01) edge = 'end'
  else if (tile.yMm + tile.heightMm > room.yMm + room.heightMm + 0.01) edge = 'end'

  for (const hole of cutouts) {
    if (!kept) break
    const holeRect: Rect = {
      xMm: hole.xMm,
      yMm: hole.yMm,
      widthMm: hole.widthMm,
      heightMm: hole.heightMm,
    }
    const hit = intersectRects(kept, holeRect)
    if (!hit) continue
    kept = subtractRect(kept, hit)
    edge = 'cross'
  }

  if (!kept || kept.widthMm <= 0.01 || kept.heightMm <= 0.01) {
    return { kept: null, offcut: null, edge }
  }

  return { kept, offcut: offcutFor(tile, kept), edge }
}

/**
 * What is left of a tile once the kept piece is taken out of it.
 *
 * Only one piece can be salvaged from a tile, so when a tile is cut on two
 * sides the bigger offcut is the one worth keeping.
 */
function offcutFor(tile: Rect, kept: Rect): Rect | null {
  const right = tile.widthMm - (kept.xMm + kept.widthMm - tile.xMm)
  const bottom = tile.heightMm - (kept.yMm + kept.heightMm - tile.yMm)
  const left = kept.xMm - tile.xMm
  const top = kept.yMm - tile.yMm

  const candidates: Rect[] = []
  if (right > 0.5) {
    candidates.push({
      xMm: tile.xMm + tile.widthMm - right,
      yMm: tile.yMm,
      widthMm: right,
      heightMm: tile.heightMm,
    })
  }
  if (bottom > 0.5) {
    candidates.push({
      xMm: tile.xMm,
      yMm: tile.yMm + tile.heightMm - bottom,
      widthMm: tile.widthMm,
      heightMm: bottom,
    })
  }
  if (left > 0.5) {
    candidates.push({ xMm: tile.xMm, yMm: tile.yMm, widthMm: left, heightMm: tile.heightMm })
  }
  if (top > 0.5) {
    candidates.push({ xMm: tile.xMm, yMm: tile.yMm, widthMm: tile.widthMm, heightMm: top })
  }
  if (candidates.length === 0) return null
  return candidates.reduce((best, c) => (rectAreaSqm(c) > rectAreaSqm(best) ? c : best))
}

/**
 * Take a rectangle out of a rectangle.
 *
 * The piece that is left is the largest of the strips around the hole, which
 * is what a tiler would keep.
 */
function subtractRect(rect: Rect, hole: Rect): Rect | null {
  const strips: Rect[] = []
  const left = hole.xMm - rect.xMm
  const right = rect.xMm + rect.widthMm - (hole.xMm + hole.widthMm)
  const bottom = hole.yMm - rect.yMm
  const top = rect.yMm + rect.heightMm - (hole.yMm + hole.heightMm)

  if (left > 0.5) {
    strips.push({ xMm: rect.xMm, yMm: rect.yMm, widthMm: left, heightMm: rect.heightMm })
  }
  if (right > 0.5) {
    strips.push({
      xMm: hole.xMm + hole.widthMm,
      yMm: rect.yMm,
      widthMm: right,
      heightMm: rect.heightMm,
    })
  }
  if (bottom > 0.5) {
    strips.push({ xMm: rect.xMm, yMm: rect.yMm, widthMm: rect.widthMm, heightMm: bottom })
  }
  if (top > 0.5) {
    strips.push({
      xMm: rect.xMm,
      yMm: hole.yMm + hole.heightMm,
      widthMm: rect.widthMm,
      heightMm: top,
    })
  }
  if (strips.length === 0) return null
  return strips.reduce((best, s) => (rectAreaSqm(s) > rectAreaSqm(best) ? s : best))
}

/**
 * Build the placement record for one laid tile.
 *
 * A tile is cut when the piece that is kept is smaller than the tile. The
 * test is "is the whole tile inside what was kept", not the other way round:
 * the kept piece is always inside the tile, so asking that way would say
 * every tile was whole.
 */
export function makePlacement(
  tile: Rect,
  kept: Rect,
  offcut: Rect | null,
  edge: CutPiece['edge'],
): TilePlacement {
  const cut = !rectInside(tile, kept)
  return {
    xMm: kept.xMm,
    yMm: kept.yMm,
    widthMm: tile.widthMm,
    heightMm: tile.heightMm,
    rotationDeg: 0,
    cut,
    keptWidthMm: kept.widthMm,
    keptHeightMm: kept.heightMm,
    keptAreaSqm: rectAreaSqm(kept),
    offcutWidthMm: offcut?.widthMm ?? 0,
    offcutHeightMm: offcut?.heightMm ?? 0,
    edge,
  }
}

// ---------------------------------------------------------------- polygons

/**
 * Clip a polygon against a convex polygon.
 *
 * The diagonal pattern needs it: the room is a rectangle, the tiles are
 * turned on their corner, and the piece that lands inside the room is a
 * triangle.
 */
export function clipPolygon(subject: Point[], clip: Point[]): Point[] {
  let output = subject
  for (let i = 0; i < clip.length; i++) {
    if (output.length === 0) return []
    const a = clip[i]
    const b = clip[(i + 1) % clip.length]
    const input = output
    output = []
    for (let j = 0; j < input.length; j++) {
      const current = input[j]
      const previous = input[(j + input.length - 1) % input.length]
      const currentInside = isLeft(a, b, current)
      const previousInside = isLeft(a, b, previous)
      if (currentInside) {
        if (!previousInside) output.push(lineIntersection(previous, current, a, b))
        output.push(current)
      } else if (previousInside) {
        output.push(lineIntersection(previous, current, a, b))
      }
    }
  }
  return output
}

/** Which side of the line a-b the point is on. */
function isLeft(a: Point, b: Point, p: Point): boolean {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0
}

/** Where the line p1-p2 meets the line a-b. */
function lineIntersection(p1: Point, p2: Point, a: Point, b: Point): Point {
  const d1x = p2.x - p1.x
  const d1y = p2.y - p1.y
  const d2x = b.x - a.x
  const d2y = b.y - a.y
  const denom = d1x * d2y - d1y * d2x
  if (Math.abs(denom) < 1e-9) return p1
  const t = ((a.x - p1.x) * d2y - (a.y - p1.y) * d2x) / denom
  return { x: p1.x + t * d1x, y: p1.y + t * d1y }
}

/** The area of a polygon, by the shoelace formula. */
export function polygonAreaSqm(points: Point[]): number {
  if (points.length < 3) return 0
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2 / 1e6
}

/** The bounding box of a polygon. */
export function polygonBounds(points: Point[]): Rect {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { xMm: minX, yMm: minY, widthMm: maxX - minX, heightMm: maxY - minY }
}

/** Turn a rectangle into its four corners. */
export function rectCorners(r: Rect): Point[] {
  return [
    { x: r.xMm, y: r.yMm },
    { x: r.xMm + r.widthMm, y: r.yMm },
    { x: r.xMm + r.widthMm, y: r.yMm + r.heightMm },
    { x: r.xMm, y: r.yMm + r.heightMm },
  ]
}

/** Turn a rectangle in the pattern's own frame into the room's frame. */
export function rotatePoints(points: Point[], degrees: number, origin: Point): Point[] {
  const rad = (degrees * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return points.map((p) => {
    const dx = p.x - origin.x
    const dy = p.y - origin.y
    return { x: origin.x + dx * cos - dy * sin, y: origin.y + dx * sin + dy * cos }
  })
}

// ---------------------------------------------------------------- cut plan

/**
 * How many of the tiles a room needs, when the offcuts are used well.
 *
 * Every cut tile gives back a piece. Sometimes that piece is big enough to
 * lay another cut, which saves a whole tile. This matches the offcuts to the
 * cuts that need them, biggest first, and never matches a cut with its own
 * offcut.
 */
export function planCuts(
  cuts: CutPiece[],
  offcuts: { widthMm: number; heightMm: number }[],
): { tilesNeeded: number; reused: number } {
  if (cuts.length === 0) return { tilesNeeded: 0, reused: 0 }

  const items = cuts.map((cut, i) => ({
    needWidth: cut.widthMm,
    needHeight: cut.heightMm,
    needArea: cut.widthMm * cut.heightMm,
    offcut: offcuts[i] ?? null,
    offcutArea: (offcuts[i]?.widthMm ?? 0) * (offcuts[i]?.heightMm ?? 0),
    served: false,
  }))

  const byNeed = [...items].sort((a, b) => b.needArea - a.needArea)
  const byOffcut = [...items].sort((a, b) => b.offcutArea - a.offcutArea)

  let reused = 0
  for (const need of byNeed) {
    if (need.served) continue
    for (const donor of byOffcut) {
      if (donor === need) continue
      if (donor.served) continue
      if (!donor.offcut) continue
      if (
        donor.offcut.widthMm >= need.needWidth - 0.01 &&
        donor.offcut.heightMm >= need.needHeight - 0.01
      ) {
        donor.served = true
        need.served = true
        reused++
        break
      }
    }
  }

  return { tilesNeeded: cuts.length - reused, reused }
}
