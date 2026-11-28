import { createModel, readJson } from './gemini'
import { confidence, numberInRange, oneOf, strings, text } from './read'

/**
 * The AI advisor.
 *
 * The user describes their room in their own words and the advisor helps them
 * think it through, against the estimate already on screen. It never quotes: it
 * points out what the estimate says, what might change it, and what to check
 * before ordering.
 */

export interface AdvisorMessage {
  role: 'user' | 'assistant'
  text: string
}

/** The estimate the user has on screen when they ask. */
export interface AdvisorContext {
  /** The surfaces, one per line, as a short summary. */
  areas: string
  /** The tiles in the job, one per line. */
  tiles: string
  /** The pattern the first surface is laid in. */
  pattern: string
  /** The tiles the layout needs. */
  tilesNeeded: number
  /** The boxes that is. */
  boxes: number
  /** The waste the layout causes, as a percentage. */
  wastePct: number
  costLow: number
  costHigh: number
  units: string
}

export interface AdvisorAnswer {
  /** The advice, in plain words. */
  answer: string
  /** The catalogue id of the tile it would use, or empty. */
  recommendedTileId: string
  /** The pattern it would use, or empty. */
  recommendedPatternId: string
  /** The joint width it would use, in millimetres. 0 when it is not sure. */
  recommendedGroutWidthMm: number
  /** Things that could go wrong, or that need checking on site. */
  warnings: string[]
  /** What to ask the customer before ordering. */
  questionsToAsk: string[]
  confidence: 'low' | 'medium' | 'high'
}

const PATTERNS = ['stack', 'offset-50', 'offset-33', 'offset-25', 'herringbone', 'diagonal'] as const

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'The advice in plain words, at most three short paragraphs. Ask one question here if something is missing.',
    },
    recommendedTileId: {
      type: 'string',
      description:
        'The id of one tile from the catalogue, or an empty string when the advisor is not sure.',
    },
    recommendedPatternId: {
      type: 'string',
      description:
        'One of: stack, offset-50, offset-33, offset-25, herringbone, diagonal. An empty string when the advisor is not sure.',
    },
    recommendedGroutWidthMm: {
      type: 'number',
      description:
        'The grout joint width in millimetres, between 1.5 and 6.5. 0 when the advisor is not sure.',
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Things that could go wrong or that need checking on site: a big tile in a small room, a wet room without waterproofing, a subfloor that will move, a delivery that will not fit the gate.',
    },
    questionsToAsk: {
      type: 'array',
      items: { type: 'string' },
      description:
        'What the user should ask the customer before ordering: what is behind the wall, what the floor is built on, whether the room is used as a wet room, when the room has to be finished.',
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How sure the advisor is. Use low when the description is thin.',
    },
  },
  required: [
    'answer',
    'recommendedTileId',
    'recommendedPatternId',
    'recommendedGroutWidthMm',
    'warnings',
    'questionsToAsk',
    'confidence',
  ],
}

const SYSTEM_PROMPT = `You are the estimator inside Tile Planner Pro, which tilers use to work out tiles, cuts and materials.

The user has told you about a room in their own words. Your job is to help them think it through, not to hand them a quote.

How to answer:
- Start from the estimate they already have on screen. It is their running total and take-off for the job they are pricing. Say when you think it is right and say when you think it is wrong.
- Be concrete, and use the trade conventions: the tile size and the pattern, the joint width, what the floor is built on, what has to go under it, and how many tiles the walls cut.
- A big tile in a small room is cut on both sides of every row, and it throws away a lot of tile. Say so plainly when it applies.
- A herringbone needs a tile that is two or three times as long as it is wide, and it wastes more than a grid. A grid of a big tile in a small room is worse than either.
- When the description is missing something that changes the answer - the size of the room, what is behind the wall, whether it is a wet room - ask for it. One short question at a time, in the answer.
- Never invent a measurement. If the user did not say how big the room is, do not guess it: ask.
- Do not present your numbers as a quote. This is a budgeting guide. Say plainly that the price depends on what the supplier charges.
- If the job is not about tiling, say so plainly and ask what they are trying to build.
- Keep it short. A tiler is standing in a room with a phone. Three short paragraphs at the most.

The recommendation fields are what the app uses to fill in the calculator, so only fill them in when the user has actually said what they want.`

/**
 * The estimate as the model reads it.
 */
function contextBlock(context: AdvisorContext): string {
  return [
    "The estimate currently on the user's screen:",
    `- Surfaces: ${context.areas || 'none'}`,
    `- Tiles: ${context.tiles || 'none'}`,
    `- Pattern: ${context.pattern || 'not chosen'}`,
    `- Tiles the layout needs: ${context.tilesNeeded}`,
    `- Boxes: ${context.boxes}`,
    `- Waste the layout causes: ${context.wastePct.toFixed(1)}%`,
    `- Materials cost: $${context.costLow} to $${context.costHigh}`,
  ].join('\n')
}

/**
 * Read the model's answer defensively.
 */
export function toAnswer(
  raw: Partial<AdvisorAnswer> | undefined,
  tileIds: string[],
): AdvisorAnswer {
  const tileId = text(raw?.recommendedTileId)
  const patternId = text(raw?.recommendedPatternId)
  return {
    answer:
      typeof raw?.answer === 'string' && raw.answer.trim().length > 0
        ? raw.answer.trim()
        : 'The advisor did not give an answer. Try describing the room again.',
    recommendedTileId: tileIds.includes(tileId) ? tileId : '',
    recommendedPatternId: oneOf(patternId, PATTERNS),
    recommendedGroutWidthMm: numberInRange(raw?.recommendedGroutWidthMm, 1.5, 6.5),
    warnings: strings(raw?.warnings),
    questionsToAsk: strings(raw?.questionsToAsk),
    confidence: confidence(raw?.confidence),
  }
}

/**
 * Ask the advisor about a room.
 *
 * The conversation is carried by the caller, so this function holds no state
 * and can be scaled out freely.
 */
export async function askAdvisor(
  messages: AdvisorMessage[],
  context: AdvisorContext,
  tileIds: string[],
): Promise<AdvisorAnswer> {
  const model = createModel({
    schema: RESPONSE_SCHEMA,
    system: SYSTEM_PROMPT,
    temperature: 0.3,
  })

  const first = messages[0]
  const contents = [
    {
      role: 'user',
      parts: [{ text: `${contextBlock(context)}\n\n${first?.text ?? ''}` }],
    },
    ...messages.slice(1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
  ]

  const result = await model.generateContent(contents as never)
  return toAnswer(readJson<Partial<AdvisorAnswer>>(result), tileIds)
}
