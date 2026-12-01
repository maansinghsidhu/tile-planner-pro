import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { setGlobalOptions } from 'firebase-functions/v2'
import { PROJECT_ID, TENANT_ID } from './admin'
import { measureRoom } from './measure'
import { identifyTile } from './identify'
import { designStudio } from './design'
import { renderRoom } from './render'
import { askAdvisor } from './advisor'
import { claimAiCall } from './usage'
import { entitlementFor, mayUseCloudAI } from './entitlement'

setGlobalOptions({ region: 'us-central1', maxInstances: 10 })

/**
 * Whether the AI endpoints only answer the app.
 *
 * It is off until there is an App Check key to check against. Turn it on
 * with AI_ENFORCE_APP_CHECK=1 once the key exists: a request without a
 * valid token is then refused before the function runs, which costs nothing.
 */
const ENFORCE_APP_CHECK = process.env.AI_ENFORCE_APP_CHECK === '1'

/** The largest photo we will look at, in base64 characters. */
const MAX_IMAGE_CHARS = 4_000_000

/** The largest question we will read. */
const MAX_QUESTION_CHARS = 2000

/** The largest single turn of the conversation we will read. */
const MAX_TURN_CHARS = 2000

/** The most turns of the conversation we will follow. */
const MAX_TURNS = 12

/** The most we will read in one go, in characters. */
const MAX_PROMPT_CHARS = 40_000

/** The address the call came from. */
export function addressOf(request: {
  rawRequest?: { ip?: string; socket?: { remoteAddress?: string } }
}): string {
  return request.rawRequest?.ip ?? request.rawRequest?.socket?.remoteAddress ?? 'unknown'
}

/**
 * The error a caller sees when the budget says no.
 */
function budgetError(reason: string | undefined, what: string): HttpsError {
  return new HttpsError(
    'resource-exhausted',
    reason === 'busy'
      ? `The ${what} is busy today. Try again tomorrow.`
      : `This device has used its ${what} for today.`,
  )
}

/**
 * The gate.
 *
 * It runs before the budget claim and before the model, so a request that
 * is not entitled costs nothing and does not use up the day's allowance
 * either. In the free mode it never says no.
 */
async function requireCloudAI(request: {
  auth?: { uid: string; token?: { firebase?: { tenant?: string } } } | null
}): Promise<void> {
  const tenant = request.auth?.token?.firebase?.tenant
  const uid = request.auth && (!tenant || tenant === TENANT_ID) ? request.auth.uid : undefined
  const allowed = await mayUseCloudAI(uid)
  if (allowed) return
  throw new HttpsError(
    'permission-denied',
    'The Studio is for subscribers. The calculator and the drawing are free.',
  )
}

/**
 * Pull the mime type out of a data URL, and the bare base64 out of either.
 */
function splitImage(dataUrl: string): { mimeType: string; data: string } {
  const mimeMatch = /data:(image\/[a-z+.-]+);base64,/.exec(dataUrl)
  const comma = dataUrl.indexOf(',')
  const data = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  return { mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg', data }
}

/**
 * Liveness check.
 */
export const tileHealth = onCall(async () => {
  return {
    ok: true,
    project: PROJECT_ID,
    time: new Date().toISOString(),
  }
})

/**
 * What this account may do.
 *
 * The client cannot read the tier's own document, so it is told. A signed-out
 * account is told the free answer, because the calculator and the drawing do
 * not need an account.
 */
export const tileGetEntitlement = onCall(async (request) => {
  const tenant = request.auth?.token?.firebase?.tenant
  if (request.auth && tenant && tenant !== TENANT_ID) {
    throw new HttpsError('permission-denied', 'Account belongs to a different tenant.')
  }
  const entitlement = await entitlementFor(request.auth?.uid)
  return entitlement
})

/**
 * Measure a room from a photograph.
 *
 * Anyone can ask. The budget and the per-address allowance are what keep it
 * affordable.
 */
export const tileMeasureRoomCall = onCall(
  { timeoutSeconds: 300, memory: '1GiB', enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    const imageBase64 = request.data?.imageBase64
    if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
      throw new HttpsError('invalid-argument', 'A photo of the room is required.')
    }
    if (imageBase64.length > MAX_IMAGE_CHARS) {
      throw new HttpsError('invalid-argument', 'That photo is too large. Try a smaller one.')
    }

    const referenceMm = Number(request.data?.referenceMm)
    if (!Number.isFinite(referenceMm) || referenceMm <= 0 || referenceMm > 5000) {
      throw new HttpsError(
        'invalid-argument',
        'Say how long one thing in the picture is, so the room can be measured.',
      )
    }

    await requireCloudAI(request)
    const claim = await claimAiCall('measure', addressOf(request))
    if (!claim.ok) throw budgetError(claim.reason, 'room measure')

    try {
      const { mimeType, data } = splitImage(imageBase64)
      return await measureRoom(
        {
          imageBase64: data,
          referenceMm,
          reference: String(request.data?.reference ?? 'something in the picture'),
        },
        mimeType,
      )
    } catch (e) {
      console.error('measureRoomCall failed', e)
      throw new HttpsError('internal', 'The room could not be measured. Try again in a moment.')
    }
  },
)

/**
 * Identify a tile from a photograph.
 */
export const tileIdentifyTileCall = onCall(
  { timeoutSeconds: 300, memory: '1GiB', enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    const imageBase64 = request.data?.imageBase64
    if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
      throw new HttpsError('invalid-argument', 'A photo of the tile is required.')
    }
    if (imageBase64.length > MAX_IMAGE_CHARS) {
      throw new HttpsError('invalid-argument', 'That photo is too large. Try a smaller one.')
    }

    const referenceMm = Number(request.data?.referenceMm)
    if (!Number.isFinite(referenceMm) || referenceMm <= 0 || referenceMm > 5000) {
      throw new HttpsError(
        'invalid-argument',
        'Say how long one thing in the picture is, so the tile can be measured.',
      )
    }

    await requireCloudAI(request)
    const claim = await claimAiCall('photo', addressOf(request))
    if (!claim.ok) throw budgetError(claim.reason, 'tile tool')

    try {
      const { mimeType, data } = splitImage(imageBase64)
      return await identifyTile(
        {
          imageBase64: data,
          referenceMm,
          reference: String(request.data?.reference ?? 'something in the picture'),
          nominalInches: request.data?.nominalInches
            ? String(request.data.nominalInches)
            : undefined,
        },
        mimeType,
      )
    } catch (e) {
      console.error('identifyTileCall failed', e)
      throw new HttpsError('internal', 'The tile could not be identified. Try again in a moment.')
    }
  },
)

/**
 * Propose three designs for a room.
 */
export const tileDesignStudioCall = onCall(
  { timeoutSeconds: 540, memory: '1GiB', enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    const brief = request.data?.brief
    if (typeof brief !== 'string' || brief.trim().length < 5) {
      throw new HttpsError('invalid-argument', 'Say what you want in a sentence or two.')
    }
    if (brief.length > MAX_QUESTION_CHARS) {
      throw new HttpsError('invalid-argument', 'That is a lot to go on. Say it more briefly.')
    }

    const catalogue = Array.isArray(request.data?.catalogue) ? request.data.catalogue : []
    if (catalogue.length === 0) {
      throw new HttpsError('invalid-argument', 'There is nothing to design with.')
    }

    await requireCloudAI(request)
    const claim = await claimAiCall('design', addressOf(request))
    if (!claim.ok) throw budgetError(claim.reason, 'design studio')

    try {
      const imageBase64 =
        typeof request.data?.imageBase64 === 'string' && request.data.imageBase64.length > 100
          ? splitImage(request.data.imageBase64).data
          : undefined
      return await designStudio({
        imageBase64,
        brief: brief.trim(),
        roomLengthMm: Number(request.data?.roomLengthMm) || 0,
        roomWidthMm: Number(request.data?.roomWidthMm) || 0,
        catalogue: catalogue.slice(0, 40),
      })
    } catch (e) {
      console.error('designStudioCall failed', e)
      throw new HttpsError('internal', 'The designs could not be made. Try again in a moment.')
    }
  },
)

/**
 * Draw the room with the new floor.
 */
export const tileRenderRoomCall = onCall(
  { timeoutSeconds: 540, memory: '1GiB', enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    const roomImageBase64 = request.data?.roomImageBase64
    if (typeof roomImageBase64 !== 'string' || roomImageBase64.length < 100) {
      throw new HttpsError('invalid-argument', 'A photo of the room is required.')
    }
    if (roomImageBase64.length > MAX_IMAGE_CHARS) {
      throw new HttpsError('invalid-argument', 'That photo is too large. Try a smaller one.')
    }

    await requireCloudAI(request)
    const claim = await claimAiCall('render', addressOf(request))
    if (!claim.ok) throw budgetError(claim.reason, 'render')

    try {
      const room = splitImage(roomImageBase64)
      const floor =
        typeof request.data?.floorImageBase64 === 'string' &&
        request.data.floorImageBase64.length > 100
          ? splitImage(request.data.floorImageBase64).data
          : undefined

      const result = await renderRoom({
        roomImageBase64: room.data,
        roomMimeType: room.mimeType,
        floorImageBase64: floor,
        tileDescription: String(request.data?.tileDescription ?? 'the tile the user chose'),
        pattern: String(request.data?.pattern ?? 'a grid'),
        groutColor: String(request.data?.groutColor ?? '#cfc8ba'),
        groutWidthMm: Number(request.data?.groutWidthMm) || 3.175,
      })

      if (!result) {
        throw new HttpsError('internal', 'The picture could not be drawn. Try again in a moment.')
      }
      return result
    } catch (e) {
      if (e instanceof HttpsError) throw e
      console.error('renderRoomCall failed', e)
      throw new HttpsError('internal', 'The picture could not be drawn. Try again in a moment.')
    }
  },
)

/**
 * Ask the advisor about a room.
 */
export const tileAskAdvisorCall = onCall(
  { timeoutSeconds: 300, memory: '1GiB', enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    const question = request.data?.question
    if (typeof question !== 'string' || question.trim().length < 10) {
      throw new HttpsError('invalid-argument', 'Describe the room in a sentence or two.')
    }
    if (question.length > MAX_QUESTION_CHARS) {
      throw new HttpsError('invalid-argument', 'That is a lot to go on. Say it more briefly.')
    }

    const rawHistory = request.data?.history
    if (rawHistory !== undefined && !Array.isArray(rawHistory)) {
      throw new HttpsError('invalid-argument', 'The conversation is not in the right shape.')
    }

    const history: { role: 'user' | 'assistant'; text: string }[] = []
    let promptChars = 0
    for (const entry of (Array.isArray(rawHistory) ? rawHistory : []) as unknown[]) {
      const item = entry as { role?: unknown; text?: unknown }
      if (item?.role !== 'user' && item?.role !== 'assistant') continue
      if (typeof item?.text !== 'string' || item.text.trim().length === 0) continue
      if (item.text.length > MAX_TURN_CHARS) {
        throw new HttpsError('invalid-argument', 'One of the messages is too long.')
      }
      promptChars += item.text.length
      history.push({ role: item.role, text: item.text })
    }
    if (history.length > MAX_TURNS) {
      throw new HttpsError('invalid-argument', 'That conversation is too long to follow.')
    }
    if (promptChars + question.length > MAX_PROMPT_CHARS) {
      throw new HttpsError('invalid-argument', 'That conversation is too long to follow.')
    }

    await requireCloudAI(request)
    const claim = await claimAiCall('advisor', addressOf(request))
    if (!claim.ok) throw budgetError(claim.reason, 'advice')

    const rawContext = (request.data?.context ?? {}) as Record<string, unknown>
    const context = {
      areas: String(rawContext.areas ?? ''),
      tiles: String(rawContext.tiles ?? ''),
      pattern: String(rawContext.pattern ?? ''),
      tilesNeeded: Number(rawContext.tilesNeeded) || 0,
      boxes: Number(rawContext.boxes) || 0,
      wastePct: Number(rawContext.wastePct) || 0,
      costLow: Number(rawContext.costLow) || 0,
      costHigh: Number(rawContext.costHigh) || 0,
      units: String(rawContext.units ?? 'metric'),
    }
    const tileIds = Array.isArray(request.data?.tileIds)
      ? (request.data.tileIds as unknown[]).filter((t): t is string => typeof t === 'string')
      : []

    try {
      return await askAdvisor(
        [...history, { role: 'user', text: question.trim() }],
        context,
        tileIds,
      )
    } catch (e) {
      console.error('askAdvisorCall failed', e)
      throw new HttpsError('internal', 'The advisor could not be reached. Try again in a moment.')
    }
  },
)

/**
 * A purchase was made.
 *
 * The purchase the store made is checked here, and only then is the Studio
 * turned on for the account. The client cannot grant it to itself.
 */
export { tileVerifyPurchase } from './purchase'
