#!/usr/bin/env node
/**
 * Read the AI counters out of Firestore, and clear them.
 *
 * The budget is checked before the model is called, so a refused call never
 * reaches the model and never costs anything. When the Studio stops
 * answering, this is where the reason is: the allowance for one address is
 * small on purpose, and a machine that keeps asking uses it up.
 *
 *   node scripts/ai-usage.mjs              what has been used today
 *   node scripts/ai-usage.mjs reset        clear today's counters
 *   node scripts/ai-usage.mjs reset 2026-11-27   clear that day instead
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { initializeApp, getApps, cert } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')

function loadCredentials() {
  const path = process.env.FIREBASE_ADMIN_KEY_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS
  if (!path) throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to the service account json.')
  const serviceAccount = require(path)
  return cert({
    projectId: serviceAccount.project_id,
    clientEmail: serviceAccount.client_email,
    privateKey: serviceAccount.private_key,
  })
}

async function main() {
  const [command = 'read', day] = process.argv.slice(2)
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: loadCredentials() })
  const db = getFirestore(app, 'tile')

  const today = new Date().toISOString().slice(0, 10)
  const which = day ?? today

  if (command === 'reset') {
    const budget = await db.collection('aiBudget').doc(which).get()
    if (budget.exists) await budget.ref.delete()

    const addresses = await db.collection('aiAddress').get()
    for (const address of addresses.docs) {
      const kinds = await address.ref.collection('days').doc(which).get()
      if (kinds.exists) await kinds.ref.delete()
    }
    process.stdout.write(JSON.stringify({ reset: which, addresses: addresses.size }) + '\n')
    return
  }

  const budget = await db.collection('aiBudget').doc(which).get()
  console.log(`day ${which}:`, budget.exists ? JSON.stringify(budget.data()) : 'nothing used')

  const addresses = await db.collection('aiAddress').get()
  console.log(`addresses seen: ${addresses.size}`)
  for (const address of addresses.docs) {
    const kinds = await address.ref.collection('days').doc(which).get()
    if (kinds.exists) {
      console.log(`  ${address.id}:`, JSON.stringify(kinds.data()))
    }
  }
}

main().catch((e) => {
  process.stderr.write(String((e && e.message) || e))
  process.exit(1)
})
