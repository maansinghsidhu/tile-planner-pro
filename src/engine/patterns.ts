import {
  clipPolygon,
  clipTile,
  makePlacement,
  polygonAreaSqm,
  polygonBounds,
  rectAreaSqm,
  rectCorners,
  rotatePoints,
  type Point,
} from './layout'
import type { Cutout, CutPiece, OriginPolicy, PatternId, Rect, TilePlacement } from './types'

/**
 * The patterns the layout engine can lay.
 *
 * A pattern is a way of covering the plane with tiles. The engine asks each
 * pattern for the layouts it can produce for an area, and keeps the best one.
 *
 * The grout is part of the pattern, not an afterthought. In a grid the tiles
 * sit one joint apart, so the pitch is the tile plus the joint. In a
 * herringbone the joints run through the pattern itself, so every tile is
 * set back by half a joint on each side and the joint is what is left over.
 */

/** Everything a pattern needs to lay an area. */
export interface PatternContext {
  /** The tile's length, mm. */
  tileLengthMm: number
  /** The tile's width, mm. */
  tileWidthMm: number
  /** The grout joint, mm. */
  groutMm: number
  /** The room's length, mm. */
  roomLengthMm: number
  /** The room's width, mm. */
  roomWidthMm: number
  /** The pattern slid sideways, mm. */
  phaseMm: number
  /** Where the pattern starts. */
  origin: OriginPolicy
  /** The holes in the area. */
  cutouts: Cutout[]
}

/** One way of laying the area. */
export interface PatternLayout {
  placements: TilePlacement[]
  cuts: CutPiece[]
  /** The phase this layout used, mm. */
  phaseMm: number
  /** How much was cut off the start edges, mm. The corner origin wants none. */
  cornerCutMm: number
  /** How far the two ends differ from each other, mm. The centre origin wants none. */
  imbalanceMm: number
}

/** A pattern. */
export interface Pattern {
  id: PatternId
  name: string
  blurb: string
  /** The waste this pattern normally needs on top of what the layout causes. */
  typicalWastePct: number
  /** Whether the tile has to be a whole multiple for the pattern to work. */
  needsWholeRatio?: boolean
  /** The layouts this pattern can produce for the area. */
  candidates(ctx: PatternContext): PatternLayout[]
}

// ---------------------------------------------------------------- helpers

/** The room, as a rectangle. */
function roomRect(ctx: PatternContext): Rect {
  return { xMm: 0, yMm: 0, widthMm: ctx.roomLengthMm, heightMm: ctx.roomWidthMm }
}

/**
 * Cut a list of laid tiles down to the area.
 *
 * Every tile is clipped against the room and the holes. A tile that lies
 * wholly outside is not needed; a tile that straddles the edge is a cut.
 */
export function buildLayout(
  ctx: PatternContext,
  tiles: { rect: Rect; rotationDeg?: number; polygon?: Point[] }[],
  phaseMm: number,
): PatternLayout {
  const room = roomRect(ctx)
  const placements: TilePlacement[] = []
  const cuts: CutPiece[] = []
  let cornerCutMm = 0
  let startCut = 0
  let endCut = 0

  for (const item of tiles) {
    const { rect, rotationDeg = 0, polygon } = item

    if (polygon) {
      const roomPolygon = rectCorners(room)
      const clipped = clipPolygon(polygon, roomPolygon)
      if (clipped.length < 3) continue
      const bounds = polygonBounds(clipped)
      if (bounds.widthMm <= 0.01 || bounds.heightMm <= 0.01) continue
      const area = polygonAreaSqm(clipped)
      // The whole tile is only in the room if nothing was cut off it.
      const whole = area >= rectAreaSqm(rect) - 0.0005
      const placement: TilePlacement = {
        xMm: bounds.xMm,
        yMm: bounds.yMm,
        widthMm: rect.widthMm,
        heightMm: rect.heightMm,
        rotationDeg,
        cut: !whole,
        keptWidthMm: bounds.widthMm,
        keptHeightMm: bounds.heightMm,
        keptAreaSqm: area,
        offcutWidthMm: 0,
        offcutHeightMm: 0,
        edge: 'cross',
      }
      placements.push(placement)
      if (!whole) {
        cuts.push({
          areaId: '',
          widthMm: bounds.widthMm,
          heightMm: bounds.heightMm,
          edge: 'cross',
        })
      }
      continue
    }

    const { kept, offcut, edge } = clipTile(room, rect, ctx.cutouts)
    if (!kept) continue

    const placement = makePlacement(rect, kept, offcut, edge)
    placements.push(placement)

    if (placement.cut) {
      cuts.push({
        areaId: '',
        widthMm: kept.widthMm,
        heightMm: kept.heightMm,
        edge,
      })
      const overshootLeft = Math.max(0, room.xMm - rect.xMm)
      const overshootRight = Math.max(0, rect.xMm + rect.widthMm - (room.xMm + room.widthMm))
      const overshootTop = Math.max(0, room.yMm - rect.yMm)
      const overshootBottom = Math.max(
        0,
        rect.yMm + rect.heightMm - (room.yMm + room.heightMm),
      )
      cornerCutMm += overshootLeft + overshootTop
      startCut += overshootLeft + overshootTop
      endCut += overshootRight + overshootBottom
    }
  }

  return {
    placements,
    cuts,
    phaseMm,
    cornerCutMm,
    imbalanceMm: Math.abs(startCut - endCut),
  }
}

/** How a layout is judged. The fewest tiles always wins. */
export function scoreLayout(layout: PatternLayout, origin: OriginPolicy): number[] {
  const tiles = layout.placements.length
  const cutTiles = layout.cuts.length
  switch (origin) {
    case 'corner':
      return [tiles, cutTiles, layout.cornerCutMm, layout.imbalanceMm]
    case 'center':
      return [tiles, cutTiles, layout.imbalanceMm, layout.cornerCutMm]
    default:
      return [tiles, cutTiles, layout.imbalanceMm, layout.cornerCutMm]
  }
}

/** Compare two scores. */
function better(a: number[], b: number[]): boolean {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    if (x !== y) return x < y
  }
  return false
}

/** The best of the layouts a pattern offered. */
export function pickBest(layouts: PatternLayout[], origin: OriginPolicy): PatternLayout | null {
  let best: PatternLayout | null = null
  let bestScore: number[] = []
  for (const layout of layouts) {
    const score = scoreLayout(layout, origin)
    if (!best || better(score, bestScore)) {
      best = layout
      bestScore = score
    }
  }
  return best
}

// ---------------------------------------------------------------- the grid family

/**
 * The grid family: the tiles line up in rows and columns.
 *
 * The offset patterns shift each row along by a fraction of a tile. A half
 * offset is the running bond that bricklayers know, a third offset is the
 * subway tile, and a quarter offset is the old Victorian pattern.
 */
function gridPattern(
  id: PatternId,
  name: string,
  blurb: string,
  rows: number,
  wastePct: number,
): Pattern {
  return {
    id,
    name,
    blurb,
    typicalWastePct: wastePct,
    candidates(ctx) {
      const a = ctx.tileLengthMm
      const b = ctx.tileWidthMm
      const g = ctx.groutMm
      const pitchX = a + g
      const pitchY = b + g

      const build = (phaseX: number, phaseY: number): PatternLayout => {
        const tiles: { rect: Rect }[] = []
        const rowCount = Math.ceil((ctx.roomWidthMm + b) / pitchY) + 2
        const colCount = Math.ceil((ctx.roomLengthMm + a) / pitchX) + 2

        for (let r = -1; r < rowCount; r++) {
          const rowY = phaseY + r * pitchY
          // Every row is shifted along by its share of a tile.
          const rowShift = rows > 1 ? ((((r % rows) + rows) % rows) * a) / rows : 0
          for (let i = -1; i < colCount; i++) {
            const x = phaseX + rowShift + i * pitchX
            tiles.push({ rect: { xMm: x, yMm: rowY, widthMm: a, heightMm: b } })
          }
        }
        return buildLayout(ctx, tiles, phaseX)
      }

      const layouts: PatternLayout[] = [build(ctx.phaseMm, ctx.phaseMm)]

      if (ctx.origin === 'center') {
        // Split what is left over between the two ends, so both ends get the
        // same cut instead of one end getting all of it.
        const colSpan = (() => {
          const n = Math.max(1, Math.ceil((ctx.roomLengthMm + g) / pitchX))
          return (n - 1) * pitchX + a
        })()
        const rowSpan = (() => {
          const n = Math.max(1, Math.ceil((ctx.roomWidthMm + g) / pitchY))
          return (n - 1) * pitchY + b
        })()
        const shiftX = (colSpan - ctx.roomLengthMm) / 2
        const shiftY = (rowSpan - ctx.roomWidthMm) / 2
        if (shiftX !== 0 || shiftY !== 0) {
          layouts.push(build(ctx.phaseMm + shiftX, ctx.phaseMm + shiftY))
        }
      }

      return layouts
    },
  }
}

// ---------------------------------------------------------------- herringbone

/**
 * Herringbone.
 *
 * The tiles step up the room in a staircase: a long tile, then one on its
 * end, then the next long tile along. It only works when the tile is a whole
 * multiple, two to one or three to one, which is how it is sold.
 *
 * The pattern is a real tiling of the plane, and the grout is part of it:
 * every tile is set back by half a joint, and what is left between the tiles
 * is the joint.
 */
function herringbonePattern(): Pattern {
  return {
    id: 'herringbone',
    name: 'Herringbone',
    blurb: 'The staircase pattern. Needs a 2:1 or 3:1 tile.',
    typicalWastePct: 18,
    needsWholeRatio: true,
    candidates(ctx) {
      const a = ctx.tileLengthMm
      const b = ctx.tileWidthMm
      const ratio = a / b
      const k = Math.round(ratio)
      if (!Number.isFinite(k) || k < 2 || Math.abs(ratio - k) > 0.02) {
        // The pattern does not work for this tile, so lay a grid instead and
        // let the warning say why.
        return gridPattern('stack', 'Stack', '', 1, 5).candidates(ctx)
      }

      const periodX = 2 * a
      const layouts: PatternLayout[] = []

      // Every position the pattern can start in. The staircase shifts by one
      // tile width each row, so a whole number of widths covers every
      // different alignment.
      const steps = Math.max(1, Math.round(periodX / b))
      for (let s = 0; s < steps; s++) {
        const phase = ctx.phaseMm + s * b
        layouts.push(buildHerringbone(ctx, phase, k))
      }
      return layouts
    },
  }
}

function buildHerringbone(ctx: PatternContext, phase: number, k: number): PatternLayout {
  const a = ctx.tileLengthMm
  const b = ctx.tileWidthMm
  const g = ctx.groutMm
  const inset = g / 2
  const periodX = 2 * a

  const tiles: { rect: Rect }[] = []
  const firstRow = -k - 1
  const lastRow = Math.ceil(ctx.roomWidthMm / b) + 1
  const firstCol = -Math.ceil(periodX / a) - 2
  const lastCol = Math.ceil((ctx.roomLengthMm + periodX) / a) + 2

  for (let r = firstRow; r <= lastRow; r++) {
    const rowY = r * b
    // The long tiles in this row.
    for (let n = firstCol; n <= lastCol; n++) {
      const x = -r * b + n * periodX + phase
      tiles.push({
        rect: {
          xMm: x + inset,
          yMm: rowY + inset,
          widthMm: a - g,
          heightMm: b - g,
        },
      })
    }
    // The tiles on their end, which run up several rows.
    for (let n = firstCol; n <= lastCol; n++) {
      const x = a - r * b + n * periodX + phase
      tiles.push({
        rect: {
          xMm: x + inset,
          yMm: rowY + inset,
          widthMm: b - g,
          heightMm: a - g,
        },
      })
    }
  }

  return buildLayout(ctx, tiles, phase)
}

// ---------------------------------------------------------------- diagonal

/**
 * The diagonal layout.
 *
 * The whole room is turned onto its corner and a plain grid is laid in the
 * turned frame. Every tile that touches the walls is a triangle, which is
 * why the pattern wastes more than a grid does.
 */
function diagonalPattern(): Pattern {
  return {
    id: 'diagonal',
    name: 'Diagonal',
    blurb: 'The room turned onto its corner. Every tile is a triangle.',
    typicalWastePct: 15,
    candidates(ctx) {
      const a = ctx.tileLengthMm
      const b = ctx.tileWidthMm
      const g = ctx.groutMm
      const pitchX = a + g
      const pitchY = b + g

      const build = (phase: number): PatternLayout => {
        const L = ctx.roomLengthMm
        const W = ctx.roomWidthMm
        const cos = Math.SQRT1_2
        const sin = Math.SQRT1_2

        // The room is turned on its corner, so in the tile's own frame it is
        // a rectangle leaning across the origin. Its corners in that frame
        // are (0, 0), (L cos, -L sin), (W cos, W sin) and ((L+W) cos, (W-L)
        // sin), which puts the grid window between them. Getting this wrong
        // leaves a quarter of the room with nothing over it.
        const minX = 0
        const maxX = (L + W) * cos
        const minY = -L * sin
        const maxY = W * sin

        const firstCol = Math.floor(minX / pitchX) - 1
        const lastCol = Math.ceil(maxX / pitchX) + 1
        const firstRow = Math.floor(minY / pitchY) - 1
        const lastRow = Math.ceil(maxY / pitchY) + 1

        const tiles: { rect: Rect; rotationDeg: number; polygon: Point[] }[] = []

        for (let i = firstCol; i <= lastCol; i++) {
          for (let j = firstRow; j <= lastRow; j++) {
            const x = phase + i * pitchX
            const y = phase + j * pitchY
            // The tile has to reach the room's turned frame at all.
            if (x + a < minX || x > maxX || y + b < minY || y > maxY) continue
            const corners: Point[] = [
              { x, y },
              { x: x + a, y },
              { x: x + a, y: y + b },
              { x, y: y + b },
            ]
            const turned = rotatePoints(corners, 45, { x: 0, y: 0 })
            tiles.push({
              rect: { xMm: x, yMm: y, widthMm: a, heightMm: b },
              rotationDeg: 45,
              polygon: turned,
            })
          }
        }

        return buildLayout(ctx, tiles, phase)
      }

      const layouts = [build(ctx.phaseMm)]
      return layouts
    },
  }
}

// ---------------------------------------------------------------- the catalogue

export const PATTERNS: Pattern[] = [
  gridPattern('stack', 'Stack', 'Tile on tile, every joint lined up. The simplest and the least wasteful.', 1, 5),
  gridPattern('offset-50', 'Half offset', 'Running bond. Every row is half a tile along.', 2, 8),
  gridPattern('offset-33', 'Third offset', 'The subway tile pattern. Every row is a third of a tile along.', 3, 10),
  gridPattern('offset-25', 'Quarter offset', 'The old Victorian pattern. Every row is a quarter of a tile along.', 4, 12),
  herringbonePattern(),
  diagonalPattern(),
]

const BY_ID = new Map(PATTERNS.map((p) => [p.id, p]))

/** The pattern with this id. */
export function patternFor(id: PatternId): Pattern {
  return BY_ID.get(id) ?? PATTERNS[0]
}

/** Every pattern, for the picker. */
export function allPatterns(): Pattern[] {
  return PATTERNS
}
