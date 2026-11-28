/**
 * Working a size out from a count.
 *
 * A photograph cannot give scale on its own. But if you know how long
 * something in the picture is, and how many tiles it spans, then the tile's
 * size follows, and everything else follows from that.
 */

/** A known length in the picture. */
export interface KnownLength {
  id: string
  label: string
  /** How long it is, in millimetres. */
  mm: number
}

/** The things you can measure a room against. */
export const KNOWN_LENGTHS: KnownLength[] = [
  { id: 'door-uk', label: 'A door (UK)', mm: 762 },
  { id: 'door-us', label: 'A door (US)', mm: 914 },
  { id: 'bath', label: 'A bath', mm: 1700 },
  { id: 'worktop', label: 'A worktop', mm: 600 },
  { id: 'card', label: 'A credit card', mm: 85.6 },
  { id: 'tile', label: 'One tile', mm: 300 },
]

/**
 * The size of one tile, given a known length and how many tiles it spans.
 *
 * A count of zero means nothing was counted, and the answer is zero rather
 * than a number nobody can use.
 */
export function sizeFromCount(referenceMm: number, count: number): number {
  if (!Number.isFinite(referenceMm) || !Number.isFinite(count)) return 0
  if (referenceMm <= 0 || count <= 0) return 0
  return referenceMm / count
}

/**
 * The length of a run, given the size of one tile and how many there are.
 */
export function lengthFromCount(sizeMm: number, count: number): number {
  if (!Number.isFinite(sizeMm) || !Number.isFinite(count)) return 0
  if (sizeMm <= 0 || count <= 0) return 0
  return sizeMm * count
}

/**
 * How sure the phone is, as a percentage.
 */
export function confidencePercent(confidence: number): number {
  if (!Number.isFinite(confidence)) return 0
  return Math.round(Math.max(0, Math.min(1, confidence)) * 100)
}
