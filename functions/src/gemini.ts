import { GoogleAuth } from 'google-auth-library'
import { PROJECT_ID } from './admin'

/**
 * The Gemini plumbing, in one place.
 *
 * Two things use a model: the ones that answer in words and the one that
 * draws. They share the location and the model list, so a change to any of
 * them happens here.
 */

const LOCATION = process.env.VERTEX_LOCATION ?? 'global'

/**
 * The models to try, in order.
 *
 * A model that has been retired, that is over its quota, or that is busy is
 * skipped and the next one is tried. That matters because the model list
 * still shows models that no longer answer.
 */
const MODELS = (process.env.GEMINI_MODEL ?? 'gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite')
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean)

/**
 * The models that draw, in order.
 *
 * These redraw a room with the tile in it, so they are the ones that answer
 * with a picture rather than with words.
 */
const IMAGE_MODELS = (
  process.env.GEMINI_IMAGE_MODEL ??
  'gemini-3.1-flash-image,gemini-nano-banana-2.1,gemini-3-pro-image'
)
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean)

const CLOUD_PLATFORM_SCOPE = 'https://www.googleapis.com/auth/cloud-platform'

/** The status codes that mean "try the next model". */
const SKIP_MODEL = new Set([404, 429, 503])

export interface ModelOptions {
  /** The shape the model has to answer in. */
  schema: unknown
  /** What the model is for, and how it should behave. */
  system: string
  /** 0 is factual, higher is looser. */
  temperature?: number
}

export interface GeminiResponse {
  response: {
    candidates: { content: { parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] } }[]
  }
}

export interface GeminiClient {
  generateContent(contents: unknown): Promise<GeminiResponse>
}

let cachedAuth: GoogleAuth | null = null

function authClient(): GoogleAuth {
  if (!cachedAuth) {
    cachedAuth = new GoogleAuth({
      scopes: [CLOUD_PLATFORM_SCOPE],
      projectId: PROJECT_ID,
    })
  }
  return cachedAuth
}

/**
 * Where the call goes.
 *
 * The global endpoint serves the Gemini models for every project. The
 * regional endpoints do not: they answer "the model is not available to your
 * project" for models the project can perfectly well use, which is a
 * confusing way to say that you are in the wrong place.
 */
function endpoint(model: string): string {
  const host =
    LOCATION === 'global' ? 'aiplatform.googleapis.com' : `${LOCATION}-aiplatform.googleapis.com`
  return (
    `https://${host}/v1/projects/${PROJECT_ID}/locations/${LOCATION}` +
    `/publishers/google/models/${model}:generateContent`
  )
}

/**
 * Build a model that answers in a given shape.
 */
export function createModel(options: ModelOptions): GeminiClient {
  const body = {
    systemInstruction: { role: 'system', parts: [{ text: options.system }] },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: options.schema,
      temperature: options.temperature ?? 0.2,
    },
  }

  return {
    async generateContent(contents: unknown): Promise<GeminiResponse> {
      const client = await authClient().getClient()
      let lastError: unknown

      for (const model of MODELS) {
        try {
          const res = await client.request<{
            candidates?: GeminiResponse['response']['candidates']
          }>({
            url: endpoint(model),
            method: 'POST',
            data: { ...body, contents },
            headers: {
              'Content-Type': 'application/json',
              'x-goog-user-project': PROJECT_ID,
            },
          })

          const json = res.data
          return { response: { candidates: json?.candidates ?? [] } }
        } catch (e) {
          lastError = e
          const status = (e as { response?: { status?: number } }).response?.status
          if (status !== undefined && SKIP_MODEL.has(status)) continue
          throw e
        }
      }

      throw lastError ?? new Error('No Gemini model was available.')
    },
  }
}

/**
 * Build a model that draws.
 *
 * It answers with a picture rather than with words, so it is asked for both
 * a text and an image and the picture is the one that is read.
 */
export function createImageModel(system: string): GeminiClient {
  const body = {
    systemInstruction: { role: 'system', parts: [{ text: system }] },
    generationConfig: {
      responseModalities: ['IMAGE', 'TEXT'],
      temperature: 0.4,
    },
  }

  return {
    async generateContent(contents: unknown): Promise<GeminiResponse> {
      const client = await authClient().getClient()
      let lastError: unknown

      for (const model of IMAGE_MODELS) {
        try {
          const res = await client.request<{
            candidates?: GeminiResponse['response']['candidates']
          }>({
            url: endpoint(model),
            method: 'POST',
            data: { ...body, contents },
            headers: {
              'Content-Type': 'application/json',
              'x-goog-user-project': PROJECT_ID,
            },
          })

          const json = res.data
          return { response: { candidates: json?.candidates ?? [] } }
        } catch (e) {
          lastError = e
          const status = (e as { response?: { status?: number } }).response?.status
          if (status !== undefined && SKIP_MODEL.has(status)) continue
          throw e
        }
      }

      throw lastError ?? new Error('No image model was available.')
    },
  }
}

/**
 * Read the model's answer.
 *
 * The model is told to answer in JSON, but it is a model, so the text is
 * read defensively rather than trusted.
 */
export function readJson<T>(result: unknown): T {
  const text =
    (
      result as {
        response?: { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      }
    ).response?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  return JSON.parse(text) as T
}

/**
 * Read the picture the model drew.
 *
 * The answer is a picture in one of the parts. It is not always the first
 * one, so every part is looked at.
 */
export function readImage(result: unknown): { mimeType: string; data: string } | null {
  const parts =
    (
      result as {
        response?: {
          candidates?: {
            content?: { parts?: { text?: string; inlineData?: { mimeType: string; data: string } }[] }
          }[]
        }
      }
    ).response?.candidates?.[0]?.content?.parts ?? []

  for (const part of parts) {
    if (part.inlineData?.data) return part.inlineData
  }
  return null
}
