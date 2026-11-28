#!/usr/bin/env node
/**
 * Set what the app is running in.
 *
 * The tier is a document, so switching it on or off is a data change and
 * not a release. Nothing about the physics is behind it: the calculator, the
 * drawing and the counting all stay free.
 *
 *   node scripts/set-mode.mjs all-free
 *   node scripts/set-mode.mjs subscribers
 *   node scripts/set-mode.mjs staff-only
 *   node scripts/set-mode.mjs show
 *
 * The mode is read with a short cache, so it takes about a minute to take
 * effect. The functions can be told to forget it at once:
 *
 *   node scripts/set-mode.mjs subscribers --forget
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { cert, getApps, initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')

function loadCredentials() {
  const path = process.env.FIREBASE_ADMIN_KEY_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS
  if (!path) {
    throw new Error(
      'Set FIREBASE_ADMIN_KEY_PATH to the service account json, or GOOGLE_APPLICATION_CREDENTIALS.',
    )
  }
  const serviceAccount = require(path)
  return {
    projectId: serviceAccount.project_id,
    clientEmail: serviceAccount.client_email,
    privateKey: serviceAccount.private_key,
  }
}

function db() {
  // The environment's own credentials when they are there, and the key file
  // otherwise.
  const app = getApps().length
    ? getApps()[0]
    : process.env.GOOGLE_APPLICATION_CREDENTIALS
      ? initializeApp()
      : initializeApp({ credential: cert(loadCredentials()) })
  return getFirestore(app)
}

const MODES = ['all-free', 'subscribers', 'staff-only']

async function main() {
  const [command] = process.argv.slice(2)
  const store = db()
  const ref = store.collection('config').doc('tier')

  if (command === 'show') {
    const snap = await ref.get()
    const data = snap.exists ? snap.data() : { mode: 'all-free' }
    process.stdout.write(JSON.stringify(data))
    return
  }

  if (!MODES.includes(command)) {
    throw new Error(`The mode must be one of ${MODES.join(', ')}`)
  }

  await ref.set({ mode: command, changedAt: new Date().toISOString() }, { merge: true })
  process.stdout.write(JSON.stringify({ mode: command }))
}

main().catch((e) => {
  process.stderr.write(String((e && e.message) || e))
  process.exit(1)
})
