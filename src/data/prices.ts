/**
 * Material price book.
 *
 * Every price is a range with a source and a date, so the app can say when
 * prices expire and the reader can go and check. Anything with no published
 * source is marked `estimated` and is the user's to change.
 *
 * Sources:
 *   Easy Takeoffs tile calculator (2026) - tile, thinset, grout and the
 *     waste allowance by pattern
 *     https://easytakeoffs.com/calculators/tile
 *   Home Project Calculator, tile cost guide (last updated 22 February 2026)
 *     https://homeprojectcalculator.com/tile-cost-calculator/
 *   CurrentCost.org, backer board cost per square foot (17 June 2026)
 *     https://currentcost.org/backer-board-cost-per-square-foot-pricing-type-size
 */

export interface PriceEntry {
  id: string
  /** Which part of the book the entry belongs to, e.g. "Tile". */
  group: string
  label: string
  unit: string
  low: number
  high: number
  source: string
  date: string
  /** No published source, so this is a placeholder and the user's to change. */
  estimated?: boolean
}

export const PRICE_BOOK: PriceEntry[] = [
  // ---- tile, by the kind of tile ----
  {
    id: 'tile.ceramic',
    group: 'Tile',
    label: 'Ceramic tile',
    unit: 'sq ft',
    low: 0.5,
    high: 7.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'tile.porcelain',
    group: 'Tile',
    label: 'Porcelain tile',
    unit: 'sq ft',
    low: 3.0,
    high: 12.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'tile.largeformat',
    group: 'Tile',
    label: 'Large format porcelain',
    unit: 'sq ft',
    low: 8.0,
    high: 25.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'tile.stone',
    group: 'Tile',
    label: 'Natural stone, marble or slate',
    unit: 'sq ft',
    low: 5.0,
    high: 35.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'tile.glass',
    group: 'Tile',
    label: 'Glass or mosaic tile',
    unit: 'sq ft',
    low: 7.0,
    high: 30.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'tile.vinyl',
    group: 'Tile',
    label: 'Vinyl or laminate sheet',
    unit: 'sq ft',
    low: 1.5,
    high: 6.0,
    source: 'no published source - placeholder',
    date: '2026-11-27',
    estimated: true,
  },

  // ---- the mortar ----
  {
    id: 'thinset.standard',
    group: 'Thinset',
    label: 'Thinset mortar, 50 lb bag',
    unit: 'bag',
    low: 15.0,
    high: 28.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'thinset.largeformat',
    group: 'Thinset',
    label: 'Large format mortar, 50 lb bag',
    unit: 'bag',
    low: 28.0,
    high: 45.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },

  // ---- the joint ----
  {
    id: 'grout.cement',
    group: 'Grout',
    label: 'Cement grout, 25 lb bag',
    unit: 'bag',
    low: 18.0,
    high: 30.0,
    source: 'Easy Takeoffs tile calculator',
    date: '2026-11-19',
  },
  {
    id: 'grout.epoxy',
    group: 'Grout',
    label: 'Epoxy grout, 25 lb bag',
    unit: 'bag',
    low: 55.0,
    high: 95.0,
    source: 'no published source - placeholder',
    date: '2026-11-27',
    estimated: true,
  },

  // ---- what is under it ----
  {
    id: 'underlayment.cementboard',
    group: 'Underlayment',
    label: 'Cement backer board',
    unit: 'sq ft',
    low: 0.75,
    high: 2.0,
    source: 'CurrentCost.org backer board guide',
    date: '2026-06-17',
  },
  {
    id: 'underlayment.levelling',
    group: 'Underlayment',
    label: 'Levelling compound, 25 kg bag',
    unit: 'bag',
    low: 18.0,
    high: 32.0,
    source: 'no published source - placeholder',
    date: '2026-11-27',
    estimated: true,
  },
  {
    id: 'underlayment.fasteners',
    group: 'Underlayment',
    label: 'Fasteners and mesh tape',
    unit: 'sq ft',
    low: 0.1,
    high: 0.5,
    source: 'CurrentCost.org backer board guide',
    date: '2026-06-17',
  },

  // ---- the wet room ----
  {
    id: 'waterproofing.membrane',
    group: 'Waterproofing',
    label: 'Waterproofing membrane',
    unit: 'sq ft',
    low: 0.25,
    high: 1.5,
    source: 'CurrentCost.org backer board guide',
    date: '2026-06-17',
  },

  // ---- the edges ----
  {
    id: 'trim.bullnose',
    group: 'Trim',
    label: 'Bullnose or trim, per foot',
    unit: 'foot',
    low: 4.0,
    high: 12.0,
    source: 'no published source - placeholder',
    date: '2026-11-27',
    estimated: true,
  },
  {
    id: 'trim.sealant',
    group: 'Trim',
    label: 'Acrylic silicone sealant, per tube',
    unit: 'tube',
    low: 4.0,
    high: 9.0,
    source: 'no published source - placeholder',
    date: '2026-11-27',
    estimated: true,
  },
]

/** The entries in the book. */
export function allPrices(): PriceEntry[] {
  return PRICE_BOOK
}

/** The entry with this id. */
export function priceFor(id: string): PriceEntry | undefined {
  return PRICE_BOOK.find((p) => p.id === id)
}

/** The entries in one group. */
export function pricesInGroup(group: string): PriceEntry[] {
  return PRICE_BOOK.filter((p) => p.group === group)
}

/**
 * The price book entry that prices a tile of this kind.
 *
 * The tile's material decides it, because that is what the price is a
 * function of. A big tile of the same material is priced as the big tile.
 */
export function priceIdForMaterial(material: string, tileLengthMm: number): string {
  const big = tileLengthMm >= 381
  switch (material) {
    case 'ceramic':
      return 'tile.ceramic'
    case 'porcelain':
      return big ? 'tile.largeformat' : 'tile.porcelain'
    case 'stone':
      return 'tile.stone'
    case 'glass':
      return 'tile.glass'
    case 'mosaic':
      return 'tile.glass'
    case 'vinyl':
    case 'carpet':
    case 'laminate':
      return 'tile.vinyl'
    default:
      return 'tile.porcelain'
  }
}
