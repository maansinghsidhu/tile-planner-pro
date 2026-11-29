/**
 * Ask the design model one question, the way the function does.
 *
 * It answers the question that matters when the Studio stops answering:
 * is the model answering at all, or is the request being refused before it
 * gets that far.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=path\to\service-account.json node scripts/call-design-model.mjs
 */
import { GoogleAuth } from 'google-auth-library'

const PROJECT_ID = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'app2-3b1ce'
const LOCATION = process.env.VERTEX_LOCATION ?? 'global'
const MODELS = (process.env.GEMINI_MODEL ?? 'gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean)

const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  projectId: PROJECT_ID,
})
const client = await auth.getClient()

const body = {
  systemInstruction: {
    role: 'system',
    parts: [{ text: 'You are a tile designer. Answer in JSON.' }],
  },
  generationConfig: {
    responseMimeType: 'application/json',
    responseSchema: {
      type: 'object',
      properties: {
        proposals: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              tileId: { type: 'string' },
            },
            required: ['name', 'tileId'],
          },
        },
        notes: { type: 'string' },
      },
      required: ['proposals', 'notes'],
    },
    temperature: 0.8,
  },
  contents: [
    {
      role: 'user',
      parts: [{ text: 'Propose three designs for a small bathroom. Use the tile id "marble".' }],
    },
  ],
}

for (const model of MODELS) {
  const started = Date.now()
  try {
    const res = await client.request({
      url:
        `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}` +
        `/publishers/google/models/${model}:generateContent`,
      method: 'POST',
      data: body,
      headers: { 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT_ID },
    })
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    console.log(`${model}: ${Math.round((Date.now() - started) / 1000)}s`)
    console.log(text.slice(0, 400))
    break
  } catch (e) {
    const status = e.response?.status
    console.log(`${model}: failed after ${Math.round((Date.now() - started) / 1000)}s, status ${status}`)
    console.log(String(e.response?.data ?? e.message).slice(0, 400))
  }
}
