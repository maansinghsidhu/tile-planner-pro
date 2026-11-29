/**
 * List the Gemini models this project can actually reach.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=path\to\service-account.json node scripts/list-models.mjs
 *
 * The catalogue is read from the global endpoint, which is the only one that
 * serves the Gemini models to every project. The regional endpoints answer
 * "this model is not available to your project" for models the project can
 * perfectly well use, which reads like a permissions problem and is not one.
 */
import { GoogleAuth } from 'google-auth-library'

const PROJECT_ID = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'maani-apps'
const LOCATION = process.env.VERTEX_LOCATION ?? 'global'

const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  projectId: PROJECT_ID,
})
const client = await auth.getClient()

const res = await client.request({
  url: 'https://aiplatform.googleapis.com/v1beta1/publishers/google/models',
  method: 'GET',
  params: { pageSize: 200 },
})

const models = res.data?.publisherModels ?? []
console.log(`${PROJECT_ID} (${LOCATION}): ${models.length} models`)

const rows = models
  .map((m) => ({
    name: (m.name ?? '').split('/').pop(),
    stage: m.launchStage ?? '',
    version: m.versionId ?? '',
  }))
  .sort((a, b) => a.name.localeCompare(b.name))

for (const r of rows) {
  console.log(`${r.name.padEnd(44)} ${r.stage.padEnd(16)} ${r.version}`)
}
