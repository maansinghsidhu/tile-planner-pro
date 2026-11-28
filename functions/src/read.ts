/**
 * Reading the model's answers.
 *
 * The model is told what shape to answer in, but it is a model, so every
 * answer is read defensively rather than trusted. Zero means "not sure", so
 * the app can tell the difference between a zero and a missing answer.
 */

/** A number, or zero when the model did not give one. */
export function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** A number inside a range, or zero when it is not. */
export function numberInRange(value: unknown, low: number, high: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  if (value < low || value > high) return 0
  return value
}

/** The strings in a list, with the rubbish taken out. */
export function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
}

/** A string, or an empty one. */
export function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback
}

/** One of a set of answers, or an empty string. */
export function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | '' {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : ''
}

/** How sure the model is. */
export function confidence(value: unknown): 'low' | 'medium' | 'high' {
  return value === 'high' || value === 'medium' ? value : 'low'
}

/** A colour, as a hex string. */
export function hexColour(value: unknown, fallback = '#cfc8ba'): string {
  if (typeof value !== 'string') return fallback
  const clean = value.trim().toLowerCase()
  return /^#[0-9a-f]{6}$/.test(clean) ? clean : fallback
}
