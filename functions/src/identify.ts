import { createModel, readJson } from './gemini'
import { confidence, numberOrZero, oneOf, text } from './read'

/**
 * Identifying a tile from a photograph.
 *
 * The question a tiler actually has is "is this the twelve by twenty four
 * I ordered, or is it the eleven and a half by twenty three and a half that
 * came instead". The answer is in the photograph, once something in it has a
 * known length.
 */

export interface IdentifyInput {
  /** The photo of the tile, as a data URL or a bare base64 string. */
  imageBase64: string
  /** How long the known measurement is, in millimetres. */
  referenceMm: number
  /** What the known measurement is. */
  reference: string
  /** The size the tile was sold as, when the user knows it. */
  nominalInches?: string
}

export interface TileReading {
  /** The real face length, in millimetres. 0 when the model is not sure. */
  lengthMm: number
  /** The real face width, in millimetres. 0 when the model is not sure. */
  widthMm: number
  /** The real thickness, in millimetres. 0 when the model is not sure. */
  thicknessMm: number
  material: string
  finish: string
  /** True when the tile is the size it was sold as. */
  isNominal: boolean
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

const MATERIALS = ['porcelain', 'ceramic', 'stone', 'glass', 'mosaic', 'vinyl', 'unknown'] as const
const FINISHES = ['matte', 'polished', 'honed', 'textured', 'glossy', 'unknown'] as const

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    lengthMm: {
      type: 'number',
      description: 'The length of the face of the tile in millimetres. 0 if you cannot tell.',
    },
    widthMm: {
      type: 'number',
      description: 'The width of the face of the tile in millimetres. 0 if you cannot tell.',
    },
    thicknessMm: {
      type: 'number',
      description: 'The thickness of the tile in millimetres, including any backing.',
    },
    material: {
      type: 'string',
      description:
        'One of: porcelain, ceramic, stone, glass, mosaic, vinyl, unknown.',
    },
    finish: {
      type: 'string',
      description: 'One of: matte, polished, honed, textured, glossy, unknown.',
    },
    isNominal: {
      type: 'boolean',
      description:
        'True when the tile is the size it was sold as. False when it is measurably smaller, which is common with porcelain.',
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'How sure you are.',
    },
    notes: {
      type: 'string',
      description:
        'One or two sentences for the user. Say what you used for the scale, and say plainly if the picture will not support an answer.',
    },
  },
  required: [
    'lengthMm',
    'widthMm',
    'thicknessMm',
    'material',
    'finish',
    'isNominal',
    'confidence',
    'notes',
  ],
}

const SYSTEM_PROMPT = `You identify a tile from a photograph for a tiler who has to know whether they got what they ordered.

The user has told you how long something in the picture is. Use that as your scale.

How to answer:
- Measure the face of the tile, edge to edge, not including any bullnose or the grout. Length and width in millimetres.
- The thickness is the whole tile, including any backing.
- Say what it is made of and how the face behaves.
- A tile is usually sold by its nominal size and is usually a little under it. A twelve by twenty four is often really about eleven and three quarters by twenty three and a half. Say so in isNominal.
- Be conservative. A photograph of a tile face on its own may not show the edges at all. If you cannot see both edges, put 0 and say so.
- Round to the nearest millimetre for the size, and to the nearest millimetre for the thickness.
- Never invent a measurement.`

/**
 * Read the model's answer defensively.
 */
export function toTileReading(raw: Record<string, unknown> | undefined): TileReading {
  return {
    lengthMm: numberOrZero(raw?.lengthMm),
    widthMm: numberOrZero(raw?.widthMm),
    thicknessMm: numberOrZero(raw?.thicknessMm),
    material: oneOf(raw?.material, MATERIALS),
    finish: oneOf(raw?.finish, FINISHES),
    isNominal: raw?.isNominal === true,
    confidence: confidence(raw?.confidence),
    notes: text(raw?.notes),
  }
}

/**
 * Identify a tile from a photograph.
 */
export async function identifyTile(
  input: IdentifyInput,
  mimeType: string,
): Promise<TileReading> {
  const model = createModel({
    schema: RESPONSE_SCHEMA,
    system: SYSTEM_PROMPT,
    temperature: 0.1,
  })

  const lines = [`The known measurement: something in this picture is ${input.referenceMm} mm long (${input.reference}).`]
  if (input.nominalInches) {
    lines.push(`The tile was sold as ${input.nominalInches}.`)
  }

  const result = await model.generateContent([
    {
      role: 'user',
      parts: [{ text: `${lines.join('\n')}\n\nIdentify this tile.` }, { inlineData: { mimeType, data: input.imageBase64 } }],
    },
  ] as never)

  return toTileReading(readJson<Record<string, unknown>>(result))
}
