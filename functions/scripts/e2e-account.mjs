#!/usr/bin/env node
/**
 * Manage the account the end to end tests sign in with.
 *
 * The tests need an account that already exists. Doing that from the admin
 * SDK keeps the test hermetic: no sign up form, no rate limits, no real
 * purchases.
 *
 *   node scripts/e2e-account.mjs ensure <email> <password>
 *   node scripts/e2e-account.mjs delete <email>
 *
 * The account is made in this app's tenant, so it belongs to this app's user
 * pool and not to the other apps that share the project.
 *
 * Every command prints one JSON object on stdout.
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { cert, getApps, initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')

/** The tenant that holds this app's accounts. */
const TENANT_ID = process.env.FIREBASE_TENANT_ID ?? 'tile-planner-r1hsz'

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

function auth() {
  const app = getApps().length
    ? getApps()[0]
    : process.env.GOOGLE_APPLICATION_CREDENTIALS
      ? initializeApp()
      : initializeApp({ credential: cert(loadCredentials()) })
  // The tenant is this app's own pool of users. Without it the account would
  // be made in the parent project, where the app would never find it.
  return getAuth(app).tenantManager().authForTenant(TENANT_ID)
}

async function main() {
  const [command, ...args] = process.argv.slice(2)
  const a = auth()

  if (command === 'ensure') {
    const [email, password] = args
    if (!email || !password) throw new Error('ensure needs an email and a password')
    let user
    try {
      user = await a.getUserByEmail(email)
    } catch {
      user = await a.createUser({ email, password, emailVerified: true, disabled: false })
    }
    await a.updateUser(user.uid, { password, emailVerified: true })
    process.stdout.write(JSON.stringify({ uid: user.uid, email }))
    return
  }

  if (command === 'delete') {
    const [email] = args
    if (!email) throw new Error('delete needs an email')
    try {
      const user = await a.getUserByEmail(email)
      await a.deleteUser(user.uid)
      process.stdout.write(JSON.stringify({ email, deleted: true }))
    } catch (e) {
      process.stdout.write(JSON.stringify({ email, deleted: false, error: String((e && e.message) || e) }))
    }
    return
  }

  throw new Error(`Unknown command: ${command}`)
}

main().catch((e) => {
  process.stderr.write(String((e && e.message) || e))
  process.exit(1)
})
