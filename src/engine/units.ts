import type { UnitSystem } from './types'

/**
 * Tile Planner Pro - units.
 *
 * Internal units are fixed and never change:
 *   - lengths      -> millimetres (mm)
 *   - areas        -> square metres (m2)
 *   - volumes      -> litres (L)
 *   - mass         -> kilograms (kg)
 *
 * Millimetres are the natural unit for tile: a 12 inch tile is exactly
 * 304.8 mm and a 1/8 inch grout joint is exactly 3.175 mm, so nothing is
 * lost on the way in. Input and output conversion happens only at the edges.
 */

export const MM_PER_IN = 25.4
export const MM_PER_FT = 304.8
export const M_PER_MM = 0.001
export const SQFT_PER_SQM = 10.763910416709722
export const SQM_PER_SQFT = 1 / SQFT_PER_SQM
export const L_PER_GALLON_US = 3.785411784
export const KG_PER_LB = 0.45359237

export const inToMm = (inch: number): number => inch * MM_PER_IN
export const mmToIn = (mm: number): number => mm / MM_PER_IN
export const ftToMm = (ft: number): number => ft * MM_PER_FT
export const mmToFt = (mm: number): number => mm / MM_PER_FT
export const mmToM = (mm: number): number => mm * M_PER_MM
export const sqmToSqft = (sqm: number): number => sqm * SQFT_PER_SQM
export const sqftToSqm = (sqft: number): number => sqft * SQM_PER_SQFT
export const lbToKg = (lb: number): number => lb * KG_PER_LB
export const kgToLb = (kg: number): number => kg / KG_PER_LB

/** Square millimetres to square metres. */
export const mm2ToSqm = (mm2: number): number => mm2 * 1e-6

/**
 * How a length is written down.
 *
 * Imperial tile work is quoted in feet and inches, and tile sizes are quoted
 * in inches, so the two are formatted differently on purpose.
 */
export function formatLength(
  mm: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(mm)) return '-'
  const { decimals, withUnit = true } = opts
  if (units === 'metric') {
    const m = mmToM(mm)
    const d = decimals ?? (Math.abs(m) >= 10 ? 2 : 3)
    return `${m.toFixed(d)}${withUnit ? ' m' : ''}`
  }
  const ft = mmToFt(mm)
  const whole = Math.floor(ft)
  const inches = (ft - whole) * 12
  // A hair under an inch is a hair under a foot, not 12 inches.
  if (inches > 11.9995) return `${whole + 1}'${withUnit ? '' : ''}`
  const rounded = Math.round(inches * 100) / 100
  if (whole === 0) return `${rounded}"${withUnit ? '' : ''}`
  if (rounded === 0) return `${whole}'${withUnit ? '' : ''}`
  return `${whole}' ${rounded}"${withUnit ? '' : ''}`
}

/** A length in inches, for tile sizes and small details. */
export function formatInches(
  mm: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(mm)) return '-'
  const { decimals, withUnit = true } = opts
  if (units === 'metric') {
    const d = decimals ?? (Math.abs(mm) >= 100 ? 0 : 1)
    return `${mm.toFixed(d)}${withUnit ? ' mm' : ''}`
  }
  const inch = mmToIn(mm)
  const d = decimals ?? 2
  return `${inch.toFixed(d)}"${withUnit ? '' : ''}`
}

/**
 * A small length in inches, snapped to the nearest sixteenth.
 *
 * Grout joints are bought in sixteenths, so 3.175 mm is 1/8 inch and not
 * 0.13 inch.
 */
export function formatFractionalInches(mm: number): string {
  const sixteenths = Math.round(mmToIn(mm) * 16)
  if (sixteenths === 0) return '0"'
  const whole = Math.floor(sixteenths / 16)
  const rest = sixteenths - whole * 16
  const names = ['', '1/16', '1/8', '3/16', '1/4', '5/16', '3/8', '7/16', '1/2', '9/16', '5/8', '11/16', '3/4', '13/16', '7/8', '15/16']
  const frac = names[rest]
  if (whole === 0) return `${frac}"`
  return rest === 0 ? `${whole}"` : `${whole} ${frac}"`
}

/** An area. */
export function formatArea(
  sqm: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(sqm)) return '-'
  const { decimals, withUnit = true } = opts
  if (units === 'metric') {
    const d = decimals ?? (sqm >= 10 ? 2 : 3)
    return `${sqm.toFixed(d)}${withUnit ? ' m2' : ''}`
  }
  const sqft = sqmToSqft(sqm)
  const d = decimals ?? (sqft >= 100 ? 0 : 1)
  return `${sqft.toFixed(d)}${withUnit ? ' sq ft' : ''}`
}

/** A volume. */
export function formatVolume(
  litres: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(litres)) return '-'
  const { decimals, withUnit = true } = opts
  if (units === 'metric') {
    const d = decimals ?? (litres >= 100 ? 0 : 1)
    return `${litres.toFixed(d)}${withUnit ? ' L' : ''}`
  }
  const gallons = litres / L_PER_GALLON_US
  const d = decimals ?? 2
  return `${gallons.toFixed(d)}${withUnit ? ' gal' : ''}`
}

/** A mass. */
export function formatMass(
  kg: number,
  units: UnitSystem,
  opts: { decimals?: number; withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(kg)) return '-'
  const { decimals, withUnit = true } = opts
  if (units === 'metric') {
    const d = decimals ?? (Math.abs(kg) >= 10 ? 1 : 2)
    return `${kg.toFixed(d)}${withUnit ? ' kg' : ''}`
  }
  const lb = kgToLb(kg)
  const d = decimals ?? (Math.abs(lb) >= 10 ? 0 : 1)
  return `${lb.toFixed(d)}${withUnit ? ' lb' : ''}`
}

/** A money amount. */
export function formatMoney(v: number): string {
  if (!Number.isFinite(v)) return '-'
  return `$${v.toLocaleString('en-US', {
    minimumFractionDigits: v < 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`
}

/**
 * Convert a length the user typed in the display unit into millimetres.
 */
export function toCanonicalMm(value: number, units: UnitSystem): number {
  return units === 'metric' ? value * 1000 : value * MM_PER_IN
}

/**
 * Convert a canonical millimetre value into the display unit for an input
 * field. Imperial tile work is quoted in inches, so that is what the field
 * shows unless the value is large enough to read better in feet.
 */
export function fromCanonicalMm(value: number, units: UnitSystem): number {
  if (units === 'metric') return mmToM(value)
  return mmToIn(value)
}

/** The unit a length input is measured in. */
export function lengthUnit(units: UnitSystem, valueMm?: number): string {
  if (units === 'metric') return 'm'
  return valueMm !== undefined && valueMm >= 914.4 ? 'ft' : 'in'
}
