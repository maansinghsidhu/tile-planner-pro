import { mmToIn, mmToM, sqmToSqft } from './units'
import type { TrowelSize, Underlayment } from './types'

/**
 * The materials that go with the tile.
 *
 * Every number here is a rule of thumb that a tiler would recognise, with
 * the working shown so it can be argued with.
 */

/** How much a cement grout weighs, kg per litre. */
export const GROUT_DENSITY_KG_PER_L = 1.6

/** How much grout is wasted. Grout goes everywhere and some is always left. */
export const GROUT_WASTE = 0.12

/** The depth of the grout joint, beyond the tile. The thinset under it. */
export const THINSET_UNDER_JOINT_MM = 1

/** A bag of cement grout, kg. The usual one is 25 pounds. */
export const GROUT_BAG_KG = 11.4

/** A bag of thinset, kg. Fifty pounds is the usual bag. */
export const THINSET_BAG_KG = 22.7

/** A bag of levelling compound, kg. */
export const LEVELLING_BAG_KG = 25

/**
 * How much a bag of thinset covers, in square feet, for a 50 pound bag.
 *
 * The notch decides it, and the tile size decides the notch. A big tile needs
 * a bigger comb, and it is usually back-buttered as well, which uses more
 * mortar and so covers less.
 *
 * Source: Easy Takeoffs tile calculator (2026), from the published coverage
 * charts of the mortar makers.
 */
export const THINSET_COVERAGE_SQFT_PER_BAG: Record<TrowelSize, number> = {
  '1/4x1/4': 85,
  '1/4x3/8': 60,
  '1/2x1/2': 45,
  '3/4x9/16': 36,
}

/**
 * How much less a bag covers when the tile is back-buttered.
 *
 * A big plank covers about 30 square feet a bag and a big square about 22,
 * against 45 for the same notch without it.
 */
export const BACKBUTTER_PLANK_FACTOR = 0.67
export const BACKBUTTER_SQUARE_FACTOR = 0.49

/** The tile is large format when one of its edges is this long, in inches. */
export const LARGE_FORMAT_INCHES = 15

/** A cement board sheet. Three by five feet. */
export const CEMENT_BOARD_SQFT = 15

/** A plywood sheet. Four by eight feet. */
export const PLYWOOD_SQFT = 32

/** How much extra underlayment is needed for cuts and overlaps. */
export const UNDERLAYMENT_WASTE = 0.1

/** How much levelling compound a square metre takes at three millimetres, kg. */
export const LEVELLING_KG_PER_SQM = 1.5

/** How much a waterproofing kit covers, in square feet. */
export const WATERPROOF_KIT_SQFT = 100

/** How much a bullnose or trim piece covers, in millimetres along the edge. */
export const TRIM_PIECE_LENGTH_MM = 300

/**
 * The thinset coverage for this tile and trowel.
 *
 * A big tile is back-buttered, which uses about a fifth more mortar and so
 * covers less of the floor with a bag.
 */
export function thinsetCoverageSqft(trowel: TrowelSize, tileLengthMm: number): number {
  const base = THINSET_COVERAGE_SQFT_PER_BAG[trowel]
  const inches = mmToIn(tileLengthMm)
  if (inches >= LARGE_FORMAT_INCHES) {
    return base * (inches >= 18 ? BACKBUTTER_SQUARE_FACTOR : BACKBUTTER_PLANK_FACTOR)
  }
  if (inches <= 6) return base * 1.1
  return base
}

/**
 * The notch to use for a tile of this size.
 *
 * The trowel is set by the tile: a small tile under a quarter inch comb, a
 * middle one under three eighths, and a big one under half an inch.
 */
export function trowelForTile(tileLengthMm: number, tileWidthMm: number): TrowelSize {
  const long = Math.max(mmToIn(tileLengthMm), mmToIn(tileWidthMm))
  if (long >= 18) return '1/2x1/2'
  if (long >= 15) return '1/2x1/2'
  if (long >= 8) return '1/4x3/8'
  return '1/4x1/4'
}

/**
 * How many bags of thinset the area needs.
 */
export function thinsetBags(areaSqm: number, trowel: TrowelSize, tileLengthMm: number): number {
  if (areaSqm <= 0) return 0
  const sqft = sqmToSqft(areaSqm)
  const coverage = thinsetCoverageSqft(trowel, tileLengthMm)
  return Math.ceil(sqft / coverage)
}

/**
 * How many sheets of underlayment the area needs.
 */
export function underlaymentSheets(areaSqm: number, kind: Underlayment): number {
  if (kind === 'none' || areaSqm <= 0) return 0
  const withWaste = areaSqm * (1 + UNDERLAYMENT_WASTE)
  if (kind === 'cement-board') return Math.ceil(sqmToSqft(withWaste) / CEMENT_BOARD_SQFT)
  if (kind === 'plywood') return Math.ceil(sqmToSqft(withWaste) / PLYWOOD_SQFT)
  return 0
}

/**
 * How many bags of levelling compound the area needs.
 */
export function levellingBags(areaSqm: number): number {
  if (areaSqm <= 0) return 0
  return Math.ceil((areaSqm * LEVELLING_KG_PER_SQM) / LEVELLING_BAG_KG)
}

/**
 * How many kits of waterproofing the area needs.
 */
export function waterproofKits(areaSqm: number): number {
  if (areaSqm <= 0) return 0
  return Math.ceil(sqmToSqft(areaSqm) / WATERPROOF_KIT_SQFT)
}

/**
 * The grout for a joint of a given area.
 *
 * The joint is filled to the depth of the tile plus the thinset under it,
 * which is why a thick tile needs more grout than a thin one.
 */
export function groutFor(
  jointAreaSqm: number,
  tileThicknessMm: number,
): { litres: number; kg: number; bags: number } {
  const depthMm = tileThicknessMm + THINSET_UNDER_JOINT_MM
  const litres = jointAreaSqm * (depthMm / 1000) * 1000 * (1 + GROUT_WASTE)
  const kg = litres * GROUT_DENSITY_KG_PER_L
  return { litres, kg, bags: Math.ceil(kg / GROUT_BAG_KG) }
}

/**
 * How much grout a square metre of tile takes, for a reference.
 *
 * Useful in the app as "about this much for a room this size" when the joint
 * area is not known yet.
 */
export function groutPerSqm(tileLengthMm: number, tileWidthMm: number, groutMm: number): number {
  const pitchX = tileLengthMm + groutMm
  const pitchY = tileWidthMm + groutMm
  // The joint area as a fraction of the whole.
  const jointFraction = 1 - (tileLengthMm * tileWidthMm) / (pitchX * pitchY)
  return jointFraction * 1000
}

/**
 * How many trim pieces the perimeter needs.
 */
export function trimPieces(perimeterM: number): number {
  if (perimeterM <= 0) return 0
  return Math.ceil((perimeterM * 1000) / TRIM_PIECE_LENGTH_MM)
}

/**
 * The metres of perimeter a room has.
 */
export function perimeterMetres(lengthMm: number, widthMm: number): number {
  return (2 * (lengthMm + widthMm)) / 1000
}

/**
 * The square metres of wall there is in a room.
 */
export function wallAreaSqm(lengthMm: number, widthMm: number, heightMm: number): number {
  const perimeter = 2 * (lengthMm + widthMm)
  return (perimeter * heightMm) / 1e6
}

/**
 * A readable number of millimetres, for the app.
 */
export function mmValue(mm: number): number {
  return Math.round(mmToM(mm) * 1000) / 1000
}
