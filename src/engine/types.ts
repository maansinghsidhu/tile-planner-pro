/**
 * Tile Planner Pro - calculation engine types.
 *
 * Internal units are fixed and never change:
 *   - lengths -> millimetres (mm)
 *   - areas   -> square metres (m2)
 *   - volumes -> litres (L)
 *   - mass    -> kilograms (kg)
 * Input/output conversion happens only at the edges (see units.ts).
 */

export type UnitSystem = 'imperial' | 'metric'

/** What the tile is made of. It changes the thickness, the weight and the advice. */
export type TileMaterial =
  | 'porcelain'
  | 'ceramic'
  | 'stone'
  | 'glass'
  | 'mosaic'
  | 'vinyl'
  | 'carpet'
  | 'laminate'

/** How the face of the tile behaves. It changes how the render is lit. */
export type TileFinish = 'matte' | 'polished' | 'honed' | 'textured' | 'glossy'

/** The patterns the layout engine can lay. */
export type PatternId =
  | 'stack'
  | 'offset-50'
  | 'offset-33'
  | 'offset-25'
  | 'herringbone'
  | 'basketweave'
  | 'pinwheel'
  | 'diagonal'

/** What part of the job an area is. */
export type AreaKind = 'floor' | 'wall' | 'backsplash' | 'shower' | 'counter'

/** Which side of a room a wall is on. */
export type WallSide = 'north' | 'east' | 'south' | 'west'

/**
 * Where the pattern starts.
 *
 * - corner: the first tile is whole and the last one is cut
 * - center: the cuts are shared between the two ends, which looks better and
 *   wastes more
 * - edge:  the cut is pushed to one side only
 */
export type OriginPolicy = 'corner' | 'center' | 'edge'

/** A rectangle, in millimetres. */
export interface Rect {
  xMm: number
  yMm: number
  widthMm: number
  heightMm: number
}

/** Something taken out of an area: a door, a window, a tub, a vanity. */
export interface Cutout {
  id: string
  name: string
  xMm: number
  yMm: number
  widthMm: number
  heightMm: number
}

/** One kind of tile in the project. */
export interface TileSpec {
  id: string
  name: string
  /** The size the tile is sold as, for the labels and the advice. */
  nominalInches?: string
  /** The face length, mm. The long way round. */
  lengthMm: number
  /** The face width, mm. */
  widthMm: number
  /** The thickness of the tile, mm. It sets the depth of the grout joint. */
  thicknessMm: number
  material: TileMaterial
  finish: TileFinish
  /** How many tiles come in a box. */
  tilesPerBox: number
  /** The design the renderer draws, when there is no photo. */
  designId?: string
  /** A photo of the real tile, as a data URL. It is drawn instead of the design. */
  photoDataUrl?: string
  /** Grout colour, as a hex string. */
  groutColor: string
  /** The grout joint width, mm. */
  groutWidthMm: number
  /**
   * Which entry in the price book prices this tile.
   *
   * The app sets it from the tile's material, so the engine does not have to
   * know anything about prices.
   */
  priceId?: string
}

/** One surface to be tiled. */
export interface Area {
  id: string
  name: string
  kind: AreaKind
  /** The length of the room, mm, along the run. */
  lengthMm: number
  /** The width of the room, mm. */
  widthMm: number
  /** The height of the wall, mm. Only used for a wall. */
  heightMm?: number
  /**
   * Which side of the room this wall is on.
   *
   * It only matters for the room view, where the walls have to meet at the
   * corners. A wall with no side is still laid out and counted.
   */
  side?: WallSide
  /** The tile laid here. */
  tileId: string
  /** The pattern laid here. */
  patternId: PatternId
  /** Where the pattern starts. */
  origin: OriginPolicy
  /** The pattern slid sideways by this much, mm. */
  phaseMm: number
  /** Extra waste on top of what the layout already wastes, as a percentage. */
  wastePct: number
  /** Holes taken out of the area. */
  cutouts: Cutout[]
  /** Whether this area is part of the job. */
  enabled: boolean
}

/**
 * A room: a floor and the walls around it.
 *
 * The engine counts every area on its own. The room view needs to know that
 * one floor and four walls belong together, and how tall the room is.
 */
export interface RoomModel {
  id: string
  name: string
  /** The floor area of this room, if it has one. */
  floorAreaId: string | null
  /** The walls, by the side they are on. */
  walls: { side: WallSide; areaId: string }[]
  /** The height of the walls, mm. */
  heightMm: number
  /** The size of the floor, mm. */
  lengthMm: number
  widthMm: number
}

/** What is under the tile, which decides what has to go down first. */
export type Underlayment = 'none' | 'cement-board' | 'levelling' | 'membrane' | 'plywood'

/** The size of the notched trowel, which decides how much mortar a bag covers. */
export type TrowelSize = '1/4x1/4' | '1/4x3/8' | '1/2x1/2' | '3/4x9/16'

/** The materials the whole job needs. */
export interface MaterialSettings {
  /** The notched trowel. */
  trowel: TrowelSize
  /** What is under the floor. */
  underlayment: Underlayment
  /** Whether the area is a wet area and needs waterproofing. */
  waterproof: boolean
  /** Whether bullnose or trim is wanted around the edge. */
  edgeTrim: boolean
}

/** A tile in the layout. */
export interface TilePlacement {
  /** The tile's own bottom-left corner, mm. */
  xMm: number
  yMm: number
  /** The tile's own size, mm. */
  widthMm: number
  heightMm: number
  /** The tile turned on its corner, degrees. */
  rotationDeg: number
  /** Whether the tile is cut to fit the area. */
  cut: boolean
  /** The size of the piece that is kept, mm. */
  keptWidthMm: number
  keptHeightMm: number
  /** The area of the piece that is kept, m2. */
  keptAreaSqm: number
  /** The piece that was cut off and can be kept for another cut, mm. */
  offcutWidthMm: number
  offcutHeightMm: number
  /** Which edge of the area the tile was cut against. */
  edge: CutPiece['edge']
}

/** A piece cut off a tile, and where it came from. */
export interface CutPiece {
  /** The area the cut belongs to. */
  areaId: string
  /** The size of the piece kept, mm. */
  widthMm: number
  heightMm: number
  /** Which edge of the area it was cut against. */
  edge: 'start' | 'end' | 'cross' | 'corner'
}

/** How bad a finding is. */
export type WarningLevel = 'info' | 'warn' | 'error'

/** Something the engine noticed. */
export interface Warning {
  level: WarningLevel
  code: string
  message: string
}

/** What one area needs. */
export interface AreaResult {
  areaId: string
  areaName: string
  kind: AreaKind
  tileId: string
  patternId: PatternId

  /** The size of the area, mm. */
  lengthMm: number
  widthMm: number
  /** The whole area, m2. */
  areaSqm: number
  /** The area less the holes, m2. */
  netAreaSqm: number

  /** The tiles the layout uses, whole and cut. */
  fullTiles: number
  cutTiles: number
  /** The tiles to buy, once the offcuts have been reused. */
  tilesFromLayout: number
  /** What a plain area division would say. */
  naiveTiles: number

  /** The grout. */
  jointLengthM: number
  groutAreaSqm: number
  groutVolumeL: number
  groutKg: number
  groutBags: number

  /** The pieces that were cut off. */
  cuts: CutPiece[]
  /** How many tiles the offcuts saved. */
  offcutsReused: number
  /** The tile that was cut up and thrown away, m2. */
  discardedAreaSqm: number

  /** The waste the layout itself causes, as a percentage of the tile bought. */
  layoutWastePct: number
  /** The waste this pattern normally needs on top, as a percentage. */
  recommendedWastePct: number
  /** The total waste, as a percentage. */
  totalWastePct: number
  /** The tiles to buy, with the waste on top. */
  tilesToBuy: number
  /** How many boxes that is. */
  boxes: number
  /** Tiles in a box. */
  tilesPerBox: number
  /** What the tiles bought cover, m2. */
  coverageSqm: number
  /** What the tiles cost, when a price is known. */
  tileCostLow: number | null
  tileCostHigh: number | null

  /** The layout, for the renderer and the cut list. */
  placements: TilePlacement[]

  warnings: Warning[]
}

/** What the whole project needs. */
export interface ProjectResult {
  areas: AreaResult[]
  totals: ProjectTotals
  warnings: Warning[]
}

/** The whole job in one place. */
export interface ProjectTotals {
  /** Every area together, m2. */
  areaSqm: number
  /** The tiles for every area. */
  tiles: number
  /** The boxes for every area. */
  boxes: number
  /** The grout for every area. */
  groutKg: number
  groutBags: number
  /** The mortar for every area. */
  mortarBags: number
  /** The levelling compound, in bags. */
  levellingBags: number
  /** The area of underlayment, m2. */
  underlaymentSqm: number
  underlaymentSheets: number
  /** The waterproofing, m2. */
  waterproofSqm: number
  /** The waterproofing kits. */
  waterproofKits: number
  /** The length of the perimeter, m, which is what the trim is measured along. */
  perimeterM: number
  /** The trim pieces the edges need. */
  trimPieces: number
  /** What the tiles cost, when a price is known. */
  tileCostLow: number | null
  tileCostHigh: number | null
  /** The cost of the whole job, when the prices are known. */
  totalCostLow: number | null
  totalCostHigh: number | null
}
