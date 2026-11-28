import { createModel, readJson } from './gemini'
import { hexColour, numberOrZero, strings, text } from './read'

/**
 * The design studio.
 *
 * The user describes the room they want and the model proposes three
 * complete designs. Every proposal names a tile from the app's own
 * catalogue, so a proposal is one the app can put straight into the
 * calculator.
 */

export interface CatalogueEntry {
  id: string
  name: string
  /** The size, as it is written on the box. */
  size: string
  /** How the design is drawn, so the model can say what it looks like. */
  design: string
}

export interface DesignInput {
  /** A photo of the room, if there is one. */
  imageBase64?: string
  /** What the user wants, in their own words. */
  brief: string
  /** The room's size, in millimetres. */
  roomLengthMm: number
  roomWidthMm: number
  /** The tiles the app can lay. */
  catalogue: CatalogueEntry[]
}

export interface DesignProposal {
  name: string
  /** The catalogue id of the tile. */
  tileId: string
  /** The pattern id. */
  patternId: string
  /** The grout colour, as a hex string. */
  groutColor: string
  /** The grout joint width, in millimetres. */
  groutWidthMm: number
  trim: string
  /** Three or four colours that go with it, as hex strings. */
  palette: string[]
  whyItWorks: string
}

export interface DesignAnswer {
  proposals: DesignProposal[]
  notes: string
}

const PATTERNS = ['stack', 'offset-50', 'offset-33', 'offset-25', 'herringbone', 'diagonal'] as const

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    proposals: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'A short name for the design, two or three words.',
          },
          tileId: {
            type: 'string',
            description:
              'The id of one tile from the catalogue. It must be exactly one of the ids given.',
          },
          patternId: {
            type: 'string',
            description:
              'One of: stack, offset-50, offset-33, offset-25, herringbone, diagonal.',
          },
          groutColor: {
            type: 'string',
            description: 'The grout colour as a hex string, for example #cfc8ba.',
          },
          groutWidthMm: {
            type: 'number',
            description:
              'The grout joint width in millimetres. Use 1.5875 for a sixteenth of an inch, 3.175 for an eighth, 6.35 for a quarter.',
          },
          trim: {
            type: 'string',
            description: 'The edge trim to use, in a few words. Empty string for none.',
          },
          palette: {
            type: 'array',
            items: { type: 'string' },
            description: 'Three or four colours that go with it, as hex strings.',
          },
          whyItWorks: {
            type: 'string',
            description:
              'Two or three sentences on why this suits the room and the brief. Be concrete about the room.',
          },
        },
        required: [
          'name',
          'tileId',
          'patternId',
          'groutColor',
          'groutWidthMm',
          'trim',
          'palette',
          'whyItWorks',
        ],
      },
      description: 'Exactly three designs, each one different from the others.',
    },
    notes: {
      type: 'string',
      description: 'One or two sentences for the user about anything the brief left open.',
    },
  },
  required: ['proposals', 'notes'],
}

const SYSTEM_PROMPT = `You are the designer inside Tile Planner Pro, which tilers use to work out what to put on a floor and a wall.

The user has told you what they want and you have been given the tiles the app can lay. Propose three complete designs.

How to answer:
- Every proposal must name one tile from the catalogue by its exact id. Never invent a tile and never use an id that is not in the list.
- Every proposal must be a different tile or a different pattern from the others.
- Choose the pattern from the size of the room. A big tile in a small room is cut on both sides of every row, so a smaller tile suits a small room better. A herringbone needs a tile that is two or three times as long as it is wide.
- The grout joint: 3.175 mm for most floors, 1.5875 mm for a wall or a polished tile, 6.35 mm for a wide rustic look.
- Say why it works in terms of the room: the light, the size, what is already in the room.
- Be honest. If the brief asks for something the catalogue cannot do, say so in the notes and propose the closest thing that works.
- Keep it short.`

/**
 * Read the model's answer defensively.
 */
export function toDesignAnswer(
  raw: Record<string, unknown> | undefined,
  catalogueIds: string[],
): DesignAnswer {
  const allowed = new Set(catalogueIds)
  const proposals = Array.isArray(raw?.proposals)
    ? raw.proposals
        .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
        .map((p) => {
          const tileId = text(p.tileId)
          const patternId = text(p.patternId)
          return {
            name: text(p.name, 'A design'),
            tileId: allowed.has(tileId) ? tileId : '',
            patternId: (PATTERNS as readonly string[]).includes(patternId) ? patternId : 'stack',
            groutColor: hexColour(p.groutColor),
            groutWidthMm: numberOrZero(p.groutWidthMm),
            trim: text(p.trim),
            palette: strings(p.palette)
              .map((c) => hexColour(c, ''))
              .filter((c) => c.length > 0),
            whyItWorks: text(p.whyItWorks),
          }
        })
        .filter((p) => p.tileId.length > 0)
    : []

  return {
    proposals: proposals.slice(0, 3),
    notes: text(raw?.notes),
  }
}

/**
 * Propose three designs for a room.
 */
export async function designStudio(input: DesignInput): Promise<DesignAnswer> {
  const model = createModel({
    schema: RESPONSE_SCHEMA,
    system: SYSTEM_PROMPT,
    temperature: 0.8,
  })

  const catalogue = input.catalogue
    .map((entry) => `- ${entry.id}: ${entry.name}, ${entry.size}, drawn as ${entry.design}`)
    .join('\n')

  const prompt = [
    `The room is ${Math.round(input.roomLengthMm)} mm by ${Math.round(input.roomWidthMm)} mm.`,
    `What the user wants: ${input.brief}`,
    '',
    'The tiles the app can lay:',
    catalogue,
    '',
    'Propose three designs.',
  ].join('\n')

  const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [
    { text: prompt },
  ]
  if (input.imageBase64) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: input.imageBase64 } })
  }

  const result = await model.generateContent([
    { role: 'user', parts },
  ] as never)

  return toDesignAnswer(
    readJson<Record<string, unknown>>(result),
    input.catalogue.map((entry) => entry.id),
  )
}
