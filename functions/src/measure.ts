import { createModel, readJson } from './gemini'
import { confidence, numberOrZero, text } from './read'

/**
 * Measuring a room from a photograph.
 *
 * A photograph cannot give scale on its own, so the user says how long
 * something in the picture is — a door, a tile, a credit card — and the model
 * uses that to work out the rest.
 */

export interface MeasureInput {
  /** The photo of the room, as a data URL or a bare base64 string. */
  imageBase64: string
  /** How long the known measurement is, in millimetres. */
  referenceMm: number
  /** What the known measurement is, so the model knows what it is looking at. */
  reference: string
}

export interface RoomOpening {
  name: string
  widthMm: number
  heightMm: number
}

export interface RoomReading {
  /** The room's length, in millimetres. 0 when the model is not sure. */
  lengthMm: number
  /** The room's width, in millimetres. 0 when the model is not sure. */
  widthMm: number
  /** The room's height, in millimetres. 0 when the model is not sure. */
  heightMm: number
  /** The openings it can see: a door, a window, a bath. */
  openings: RoomOpening[]
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    lengthMm: {
      type: 'number',
      description:
        'The length of the room floor in millimetres, measured along the longer wall. 0 if you cannot tell.',
    },
    widthMm: {
      type: 'number',
      description:
        'The width of the room floor in millimetres, measured along the shorter wall. 0 if you cannot tell.',
    },
    heightMm: {
      type: 'number',
      description: 'The floor to ceiling height in millimetres. 0 if it is not in the picture.',
    },
    openings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'What it is: a door, a window, a bath, a shower.',
          },
          widthMm: { type: 'number', description: 'Its width in millimetres. 0 if unknown.' },
          heightMm: { type: 'number', description: 'Its height in millimetres. 0 if unknown.' },
        },
        required: ['name', 'widthMm', 'heightMm'],
      },
      description: 'The openings you can see in the picture. Empty if you cannot see any.',
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How sure you are of the measurements.',
    },
    notes: {
      type: 'string',
      description:
        'One or two sentences for the user. Say what you used for the scale, and say so plainly if the picture is too far away or too dark to measure from.',
    },
  },
  required: ['lengthMm', 'widthMm', 'heightMm', 'openings', 'confidence', 'notes'],
}

const SYSTEM_PROMPT = `You measure a room from a photograph for a tiler who has to order the right amount of tile.

The user has told you how long one thing in the picture is. Use that as your scale and work everything else out from it.

How to answer:
- Measure the floor. The length is along the longer wall and the width along the shorter one, both in millimetres, at the level of the finished floor.
- The height is floor to ceiling, in millimetres. If the ceiling is not in the picture, say 0.
- List the openings you can see: a door, a window, a bath, a shower. Give each its width and height in millimetres. A standard internal door is about 762 mm wide and 2030 mm high; a standard bath is about 1700 mm long.
- Work from the walls and the floor, not from the ceiling, unless you can see the floor clearly.
- Be conservative. If the picture is blurry, dark, or taken from such an angle that the far wall is hidden, set the confidence to low and say what is wrong with it in the notes.
- Never invent a measurement. If you cannot tell, put 0 and say so.
- Round to the nearest 10 mm. A tiler does not need more than that.`

/**
 * Read the model's answer defensively.
 */
export function toReading(raw: Record<string, unknown> | undefined): RoomReading {
  const openings = Array.isArray(raw?.openings)
    ? raw.openings
        .filter((o): o is Record<string, unknown> => !!o && typeof o === 'object')
        .map((o) => ({
          name: text(o.name),
          widthMm: numberOrZero(o.widthMm),
          heightMm: numberOrZero(o.heightMm),
        }))
        .filter((o) => o.name.length > 0)
    : []

  return {
    lengthMm: numberOrZero(raw?.lengthMm),
    widthMm: numberOrZero(raw?.widthMm),
    heightMm: numberOrZero(raw?.heightMm),
    openings,
    confidence: confidence(raw?.confidence),
    notes: text(raw?.notes),
  }
}

/**
 * Measure a room from a photograph.
 *
 * The model never sees the raw base64 in a prompt string — it is passed as
 * inline image data so the bytes are not mangled by escaping.
 */
export async function measureRoom(
  input: MeasureInput,
  mimeType: string,
): Promise<RoomReading> {
  const model = createModel({
    schema: RESPONSE_SCHEMA,
    system: SYSTEM_PROMPT,
    temperature: 0.1,
  })

  const referenceLine = `The known measurement: something in this picture is ${input.referenceMm} mm long (${input.reference}).`

  const result = await model.generateContent([
    {
      role: 'user',
      parts: [
        { text: `${referenceLine}\n\nMeasure this room.` },
        { inlineData: { mimeType, data: input.imageBase64 } },
      ],
    },
  ] as never)

  return toReading(readJson<Record<string, unknown>>(result))
}
