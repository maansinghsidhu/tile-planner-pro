import type {
  AreaKind,
  AreaResult,
  CutPiece,
  TileFinish,
  TileSpec,
  WallSide,
} from '@/engine'

/**
 * The drawing, described without a canvas.
 *
 * The scene is the contract between the engine and whatever draws it. A
 * canvas, a sheet of paper and the end-to-end screenshots all draw the same
 * scene, so they cannot disagree with each other or with the numbers.
 */

/** Where a surface sits. */
export type SurfacePlacement =
  | { kind: 'flat' }
  | { kind: 'floor' }
  | { kind: 'wall'; side: WallSide }

/** One tile in the drawing. */
export interface SceneTile {
  /** The tile's own bottom-left corner, in surface millimetres. */
  xMm: number
  yMm: number
  /** The tile's own size, in millimetres. */
  widthMm: number
  heightMm: number
  /** The tile turned on its corner, degrees. */
  rotationDeg: number
  /** The size of the piece that is kept, in millimetres. */
  keptWidthMm: number
  keptHeightMm: number
  /** Whether the tile was cut to fit. */
  cut: boolean
  /** Which edge it was cut against. */
  edge: CutPiece['edge']
}

/** The cut list, grouped by the size of the piece. */
export interface CutSummary {
  widthMm: number
  heightMm: number
  count: number
}

/** One surface to be drawn. */
export interface SceneSurface {
  areaId: string
  areaName: string
  kind: AreaKind
  /** The surface's own size, in millimetres. */
  widthMm: number
  heightMm: number
  placement: SurfacePlacement
  /** The procedural design to fill the tiles with. */
  designId: string
  /** The user's own photo of the tile, if there is one. */
  photoDataUrl?: string
  groutColor: string
  groutMm: number
  finish: TileFinish
  /** The tile's own size, in millimetres, which sets the scale of the design. */
  tileWidthMm: number
  tileHeightMm: number
  /** The pattern the surface is laid in. */
  patternId: string
  tiles: SceneTile[]
  cuts: CutSummary[]
}

/** A room: a floor and the walls around it. */
export interface SceneRoom {
  id: string
  name: string
  /** The size of the floor, in millimetres. */
  lengthMm: number
  widthMm: number
  /** The height of the walls, in millimetres. */
  heightMm: number
  floor: SceneSurface | null
  walls: SceneSurface[]
}

/**
 * Turn an engine result into something to draw.
 */
export function buildScene(
  result: AreaResult,
  tile: TileSpec,
  placement: SurfacePlacement = { kind: 'flat' },
): SceneSurface {
  const tiles: SceneTile[] = result.placements.map((p) => ({
    xMm: p.xMm,
    yMm: p.yMm,
    widthMm: p.widthMm,
    heightMm: p.heightMm,
    rotationDeg: p.rotationDeg,
    keptWidthMm: p.keptWidthMm,
    keptHeightMm: p.keptHeightMm,
    cut: p.cut,
    edge: p.edge,
  }))

  return {
    areaId: result.areaId,
    areaName: result.areaName,
    kind: result.kind,
    widthMm: result.lengthMm,
    heightMm: result.widthMm,
    placement,
    designId: tile.designId ?? 'plain',
    photoDataUrl: tile.photoDataUrl,
    groutColor: tile.groutColor,
    groutMm: tile.groutWidthMm,
    finish: tile.finish,
    tileWidthMm: tile.lengthMm,
    tileHeightMm: tile.widthMm,
    patternId: result.patternId,
    tiles,
    cuts: summariseCuts(result.cuts),
  }
}

/**
 * Group the cut pieces by the size of the piece.
 *
 * The layout sheet prints them like this, because a tiler wants to know how
 * many pieces of a size there are, not one line per tile.
 */
export function summariseCuts(cuts: CutPiece[]): CutSummary[] {
  const groups = new Map<string, CutSummary>()
  for (const cut of cuts) {
    // A tenth of a millimetre is close enough for a cut list.
    const widthMm = Math.round(cut.widthMm * 10) / 10
    const heightMm = Math.round(cut.heightMm * 10) / 10
    const key = `${widthMm}x${heightMm}`
    const existing = groups.get(key)
    if (existing) existing.count += 1
    else groups.set(key, { widthMm, heightMm, count: 1 })
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.widthMm - b.widthMm)
}

/**
 * Put the surfaces of a room together.
 */
export function buildRoomScene(
  room: { id: string; name: string; lengthMm: number; widthMm: number; heightMm: number },
  floor: SceneSurface | null,
  walls: { side: WallSide; surface: SceneSurface }[],
): SceneRoom {
  return {
    id: room.id,
    name: room.name,
    lengthMm: room.lengthMm,
    widthMm: room.widthMm,
    heightMm: room.heightMm,
    floor,
    walls: walls.map((w) => w.surface),
  }
}
