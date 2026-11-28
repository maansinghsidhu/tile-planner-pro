import { createImageModel, readImage } from './gemini'

/**
 * The photorealistic render.
 *
 * The model is given the room and told what the floor should look like. It
 * may also be given the app's own drawing of the floor, so it is told
 * rather than left to invent the pattern.
 */

export interface RenderInput {
  /** The photo of the room. */
  roomImageBase64: string
  /** The room photo's mime type. */
  roomMimeType: string
  /** The app's own drawing of the floor, so the model is told the pattern. */
  floorImageBase64?: string
  /** What the floor is made of, in words. */
  tileDescription: string
  /** The pattern it is laid in. */
  pattern: string
  /** The grout colour, as a hex string. */
  groutColor: string
  /** The grout joint width, in millimetres. */
  groutWidthMm: number
}

export interface RenderResult {
  /** The picture, as a data URL. */
  dataUrl: string
  mimeType: string
}

const SYSTEM_PROMPT = `You redraw a photograph of a room with a new floor.

Keep the room exactly as it is: the same shape, the same walls, the same windows, the same light, the same camera position and the same lens. Change only the floor.

The floor is laid in the tile and pattern described, with the joint colour and width described. The tile should run the length of the room, from wall to wall, and the pattern should be correct for the size of the room. The joints between the tiles must be visible at the width described.

Answer with the picture.`

/**
 * The prompt that says what the floor should look like.
 */
export function floorPrompt(input: RenderInput): string {
  const jointMm = Math.round(input.groutWidthMm * 100) / 100
  return [
    `Redraw this room with a new floor.`,
    `The floor is ${input.tileDescription}, laid in a ${input.pattern} pattern.`,
    `The joints are ${input.groutColor} and ${jointMm} mm wide.`,
    `Keep the room, the light and the camera exactly as they are. Change only the floor.`,
  ].join(' ')
}

/**
 * Draw the room with the new floor.
 */
export async function renderRoom(input: RenderInput): Promise<RenderResult | null> {
  const model = createImageModel(SYSTEM_PROMPT)

  const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [
    { text: floorPrompt(input) },
    { inlineData: { mimeType: input.roomMimeType, data: input.roomImageBase64 } },
  ]

  if (input.floorImageBase64) {
    // The app's own drawing, so the model is told what the floor should look
    // like rather than being asked to invent the pattern.
    parts.push({ inlineData: { mimeType: 'image/png', data: input.floorImageBase64 } })
  }

  const result = await model.generateContent([{ role: 'user', parts }] as never)
  const image = readImage(result)
  if (!image) return null

  return {
    dataUrl: `data:${image.mimeType};base64,${image.data}`,
    mimeType: image.mimeType,
  }
}
