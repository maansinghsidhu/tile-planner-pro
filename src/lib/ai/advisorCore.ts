import type { AdvisorAnswer, AdvisorContext, AdvisorMessage } from './types'

/**
 * The parts of the advisor that are pure arithmetic.
 *
 * They sit between the page and whichever implementation is answering, so the
 * page never has to know. Everything here is testable without a network, a
 * model or a mock.
 */

/** The most turns of the conversation that are followed. */
export const MAX_HISTORY = 12

/**
 * The estimate the advisor reads.
 */
export function buildContext(input: {
  areas: { name: string; lengthMm: number; widthMm: number; patternId: string; tiles: number }[]
  tiles: { name: string; size: string }[]
  patternId: string
  tilesNeeded: number
  boxes: number
  wastePct: number
  costLow: number
  costHigh: number
  units: string
}): AdvisorContext {
  return {
    areas: input.areas
      .map(
        (a) =>
          `${a.name}: ${Math.round(a.lengthMm)} x ${Math.round(a.widthMm)} mm, ${a.patternId}, ${a.tiles} tiles`,
      )
      .join('; '),
    tiles: input.tiles.map((t) => `${t.name} (${t.size})`).join('; '),
    pattern: input.patternId,
    tilesNeeded: input.tilesNeeded,
    boxes: input.boxes,
    wastePct: input.wastePct,
    costLow: input.costLow,
    costHigh: input.costHigh,
    units: input.units,
  }
}

/**
 * Keep the conversation short.
 *
 * The window always opens on something the user said: a conversation that
 * opens with an answer is one the model cannot follow.
 */
export function capHistory(
  history: AdvisorMessage[],
  max = MAX_HISTORY,
): AdvisorMessage[] {
  const trimmed = history.slice(-max)
  const firstUser = trimmed.findIndex((m) => m.role === 'user')
  if (firstUser > 0) return trimmed.slice(firstUser)
  return trimmed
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

/**
 * Read the advisor's answer.
 *
 * The server clamps the shape of the answer. This clamps it again, and it
 * clamps it to what is physically possible, so a bad number can never reach
 * the calculator.
 */
export function normaliseAnswer(
  raw: Partial<AdvisorAnswer> | undefined,
  allowedTiles: string[],
  allowedPatterns: string[],
): AdvisorAnswer {
  const tileId = typeof raw?.recommendedTileId === 'string' ? raw.recommendedTileId : ''
  const patternId =
    typeof raw?.recommendedPatternId === 'string' ? raw.recommendedPatternId : ''

  return {
    answer:
      typeof raw?.answer === 'string' && raw.answer.trim().length > 0
        ? raw.answer.trim()
        : 'The advisor did not give an answer. Try describing the room again.',
    recommendedTileId: allowedTiles.includes(tileId) ? tileId : '',
    recommendedPatternId: allowedPatterns.includes(patternId) ? patternId : '',
    recommendedGroutWidthMm: numberInRange(raw?.recommendedGroutWidthMm, 1.5, 6.5),
    warnings: strings(raw?.warnings),
    questionsToAsk: strings(raw?.questionsToAsk),
    confidence:
      raw?.confidence === 'high' || raw?.confidence === 'medium' ? raw.confidence : 'low',
  }
}
