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
>(functions, 'tileMeasureRoomCall')

const identifyFn = httpsCallable<
  { imageBase64: string; referenceMm: number; reference: string; nominalInches?: string },
  TileReading
>(functions, 'tileIdentifyTileCall')

const designFn = httpsCallable<
  {
    imageBase64?: string
    brief: string
    roomLengthMm: number
    roomWidthMm: number
    catalogue: { id: string; name: string; size: string; design: string }[]
  },
  DesignAnswer
>(functions, 'tileDesignStudioCall')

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
>(functions, 'tileRenderRoomCall')

const advisorFn = httpsCallable<
  {
    question: string
    history: { role: 'user' | 'assistant'; text: string }[]
    context: unknown
    tileIds: string[]
  },
  AdvisorAnswer
>(functions, 'tileAskAdvisorCall')

/**
 * Call the server, and try once more if it was not ready.
 *
 * A function that has just been deployed answers the first request with a
 * plain failure while the instance starts. That is not the answer being
 * wrong, so it is asked again once the instance is warm.
 */
async function call<T>(request: () => Promise<{ data: T }>): Promise<T> {
  try {
    return (await request()).data
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (code !== 'functions/internal' && code !== 'functions/unavailable') throw e
    await new Promise((resolve) => setTimeout(resolve, 2500))
    return (await request()).data
  }
}

/** Measure a room from a photograph. */
export const cloudMeasure: RoomMeasurer = {
  async measure(input) {
    return normaliseRoom(await call(() => measureFn(input)))
  },
}

/** Identify a tile from a photograph. */
export const cloudIdentify: TileIdentifier = {
  async identify(input) {
    return normaliseTile(await call(() => identifyFn(input)))
  },
}

/** Propose three designs for a room. */
export const cloudDesign: Designer = {
  async design(input) {
    const answer = await call(() => designFn(input))
    return normaliseDesign(answer, tileIds(), patternIds())
  },
}

/** Draw the room with the new floor. */
export const cloudRender: Renderer = {
  async render(input) {
    const answer = await call(() => renderFn(input))
    return answer ?? null
  },
}

/** Ask the advisor about a room. */
export const cloudAdvisor: Advisor = {
  async ask({ question, history, context }) {
    const answer = await call(() =>
      advisorFn({
        question,
        history: capHistory(history) as AdvisorMessage[],
        context,
        tileIds: tileIds(),
      }),
    )
    return answer
  },
}
