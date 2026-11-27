import { inToMm } from './units'
import type { TileFinish, TileMaterial, TileSpec } from './types'

/**
 * The tile catalogue.
 *
 * These are the sizes that are actually sold. A tile is sold as a nominal
 * size: a "twelve by twelve" is usually about 11.8 inches face to face, and
 * a "twelve by twenty four" is usually 11.8 by 23.6. The catalogue carries
 * the real face size, because the difference is three percent of the tile
 * and every other calculator gets it wrong.
 */

export interface TilePreset {
  id: string
  name: string
  /** The nominal size, inches, for the label. */
  nominalInches: string
  lengthMm: number
  widthMm: number
  thicknessMm: number
  material: TileMaterial
  finish: TileFinish
  tilesPerBox: number
  designId: string
}

/**
 * How much smaller a tile is than its nominal size.
 *
 * Most porcelain and ceramic is made to a nominal size and comes out a little
 * under it. Three percent is the usual figure.
 */
export const NOMINAL_SHORTFALL = 0.97

function preset(
  id: string,
  name: string,
  nominalInches: string,
  lengthIn: number,
  widthIn: number,
  thicknessMm: number,
  material: TileMaterial,
  finish: TileFinish,
  tilesPerBox: number,
  designId: string,
): TilePreset {
  return {
    id,
    name,
    nominalInches,
    lengthMm: Math.round(inToMm(lengthIn) * NOMINAL_SHORTFALL),
    widthMm: Math.round(inToMm(widthIn) * NOMINAL_SHORTFALL),
    thicknessMm,
    material,
    finish,
    tilesPerBox,
    designId,
  }
}

export const TILE_PRESETS: TilePreset[] = [
  preset('square-12', 'Twelve by twelve', '12" x 12"', 12, 12, 9.5, 'porcelain', 'matte', 11, 'stone'),
  preset('square-18', 'Eighteen by eighteen', '18" x 18"', 18, 18, 10, 'porcelain', 'matte', 6, 'stone'),
  preset('square-24', 'Twenty four by twenty four', '24" x 24"', 24, 24, 10, 'porcelain', 'matte', 4, 'stone'),
  preset('rect-12x24', 'Twelve by twenty four', '12" x 24"', 24, 12, 9.5, 'porcelain', 'matte', 8, 'marble'),
  preset('rect-12x36', 'Twelve by thirty six', '12" x 36"', 36, 12, 10, 'porcelain', 'matte', 6, 'wood'),
  preset('rect-8x48', 'Eight by forty eight', '8" x 48"', 48, 8, 10, 'porcelain', 'matte', 10, 'wood'),
  preset('rect-6x24', 'Six by twenty four', '6" x 24"', 24, 6, 9, 'ceramic', 'glossy', 16, 'subway'),
  preset('square-6', 'Six by six', '6" x 6"', 6, 6, 8, 'ceramic', 'glossy', 24, 'subway'),
  preset('rect-4x16', 'Four by sixteen', '4" x 16"', 16, 4, 8, 'ceramic', 'glossy', 32, 'brick'),
  preset('rect-3x6', 'Three by six', '3" x 6"', 6, 3, 8, 'ceramic', 'glossy', 44, 'subway'),
  preset('mosaic-4', 'Mosaic sheet', '4" x 4" sheet', 4, 4, 8, 'mosaic', 'glossy', 6, 'mosaic'),
  preset('mosaic-2', 'Penny mosaic', '2" x 2" sheet', 2, 2, 6, 'mosaic', 'glossy', 16, 'penny'),
  preset('hex-4', 'Hex mosaic', '4" hex sheet', 4, 4, 7, 'mosaic', 'matte', 6, 'hex'),
  preset('stone-16x16', 'Slate sixteen', '16" x 16"', 16, 16, 12, 'stone', 'textured', 6, 'slate'),
  preset('marble-12x12', 'Marble twelve', '12" x 12"', 12, 12, 10, 'stone', 'polished', 11, 'marble'),
]

/** The default grout joint, mm. */
export const DEFAULT_GROUT_MM = 3.175

/** The grout joints that are sold, mm. */
export const GROUT_WIDTHS_MM = [
  { mm: 1.5875, label: '1/16"' },
  { mm: 2.38125, label: '3/32"' },
  { mm: 3.175, label: '1/8"' },
  { mm: 4.7625, label: '3/16"' },
  { mm: 6.35, label: '1/4"' },
]

/** The grout colour for each kind of tile, so the app can start somewhere sensible. */
export const DEFAULT_GROUT_COLOR = '#cfc8ba'

/** Turn a preset into a tile the user can edit. */
export function tileFromPreset(preset: TilePreset): TileSpec {
  return {
    id: preset.id,
    name: preset.name,
    nominalInches: preset.nominalInches,
    lengthMm: preset.lengthMm,
    widthMm: preset.widthMm,
    thicknessMm: preset.thicknessMm,
    material: preset.material,
    finish: preset.finish,
    tilesPerBox: preset.tilesPerBox,
    designId: preset.designId,
    groutColor: DEFAULT_GROUT_COLOR,
    groutWidthMm: DEFAULT_GROUT_MM,
  }
}

/** A tile of the user's own making. */
export function customTile(name = 'Custom tile'): TileSpec {
  return {
    id: `custom-${Date.now().toString(36)}`,
    name,
    lengthMm: 304.8,
    widthMm: 304.8,
    thicknessMm: 9.5,
    material: 'porcelain',
    finish: 'matte',
    tilesPerBox: 11,
    designId: 'stone',
    groutColor: DEFAULT_GROUT_COLOR,
    groutWidthMm: DEFAULT_GROUT_MM,
  }
}

/** The presets, for the picker. */
export function allPresets(): TilePreset[] {
  return TILE_PRESETS
}

/**
 * The usual thickness of a tile of this kind, mm.
 *
 * Used when the user types a size but not a thickness.
 */
export function typicalThickness(material: TileMaterial): number {
  switch (material) {
    case 'porcelain':
      return 10
    case 'ceramic':
      return 8
    case 'stone':
      return 12
    case 'glass':
      return 8
    case 'mosaic':
      return 7
    case 'vinyl':
      return 2.5
    case 'carpet':
      return 8
    case 'laminate':
      return 8
  }
}
