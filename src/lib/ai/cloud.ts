import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { capHistory } from './advisorCore'
import { normaliseDesign, normaliseRoom, normaliseTile, patternIds, tileIds } from './studioCore'
import type {
  Advisor,
  AdvisorAnswer,
  AdvisorMessage,
  DesignAnswer,
  Designer,
  RenderResult,
  Renderer,
  RoomMeasurer,
  RoomReading,
  TileIdentifier,
  TileReading,
} from './types'

/**
 * The cloud side of the AI.
 *
 * These are the expensive implementations: every one of them is a model call.
 * The pages call them through the router in index.ts, so the app does not know
 * they are in the cloud.
 */

const measureFn = httpsCallable<
  { imageBase64: string; referenceMm: number; reference: string },
  RoomReading
>(functions, 'measureRoomCall')

const identifyFn = httpsCallable<
  { imageBase64: string; referenceMm: number; reference: string; nominalInches?: string },
  TileReading
>(functions, 'identifyTileCall')

const designFn = httpsCallable<
  {
    imageBase64?: string
    brief: string
    roomLengthMm: number
    roomWidthMm: number
    catalogue: { id: string; name: string; size: string; design: string }[]
  },
  DesignAnswer
>(functions, 'designStudioCall')

const renderFn = httpsCallable<
  {
    roomImageBase64: string
    floorImageBase64?: string
    tileDescription: string
    pattern: string
    groutColor: string
    groutWidthMm: number
  },
  RenderResult
>(functions, 'renderRoomCall')

const advisorFn = httpsCallable<
  {
    question: string
    history: { role: 'user' | 'assistant'; text: string }[]
    context: unknown
    tileIds: string[]
  },
  AdvisorAnswer
>(functions, 'askAdvisorCall')

/** Measure a room from a photograph. */
export const cloudMeasure: RoomMeasurer = {
  async measure(input) {
    const res = await measureFn(input)
    return normaliseRoom(res.data)
  },
}

/** Identify a tile from a photograph. */
export const cloudIdentify: TileIdentifier = {
  async identify(input) {
    const res = await identifyFn(input)
    return normaliseTile(res.data)
  },
}

/** Propose three designs for a room. */
export const cloudDesign: Designer = {
  async design(input) {
    const res = await designFn(input)
    return normaliseDesign(res.data, tileIds(), patternIds())
  },
}

/** Draw the room with the new floor. */
export const cloudRender: Renderer = {
  async render(input) {
    const res = await renderFn(input)
    return res.data ?? null
  },
}

/** Ask the advisor about a room. */
export const cloudAdvisor: Advisor = {
  async ask({ question, history, context }) {
    const res = await advisorFn({
      question,
      history: capHistory(history) as AdvisorMessage[],
      context,
      tileIds: tileIds(),
    })
    return res.data
  },
}
