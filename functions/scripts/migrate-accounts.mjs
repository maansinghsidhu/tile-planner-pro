#!/usr/bin/env node
/**
 * Move the accounts from the old projects into the shared one.
 *
 * The project is shared with the other two apps, and each app has its own
 * tenant, so an account goes into the tenant of the app it belongs to.
 *
 * The account keeps its uid, because the data that was copied across hangs
 * off it. An account made with a new uid would not find its own projects.
 *
 *   node scripts/migrate-accounts.mjs
 */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
const { cert, initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')

const KEYS = {
  'app1-9a6c0': 'C:/Users/maani/Downloads/app1-9a6c0-firebase-adminsdk-fbsvc-de9fb4b209.json',
  'app2-3b1ce': 'C:/Users/maani/Downloads/app2-3b1ce-firebase-adminsdk-fbsvc-94920ae71e.json',
  'maani-apps': 'C:/Users/maani/Downloads/maani-apps-firebase-adminsdk-fbsvc.json',
}

/** The tenant each old project became. */
const TENANTS = {
  'app1-9a6c0': 'fence-planner-py4om',
  'app2-3b1ce': 'tile-planner-r1hsz',
}

/**
 * The passwords for the accounts that are copied.
 *
 * The old export holds the password hashes, which cannot be moved, so the
 * accounts are given a password here. The reviewer account for the Play
 * listing keeps the one the listing names.
 */
const PASSWORDS = {
  'e2e-pro@fenceplanner.app': 'Fpp!E2E2026#x',
  'smoketest@fenceplanner.app': 'Fpp!Smoke#2026',
  'e2e@tileplanner.app': 'Tpp!E2E2026#x',
  'android.test@tileplanner.pro': 'Tpp!Android#2026',
}

function appFor(projectId) {
  const key = JSON.parse(readFileSync(KEYS[projectId], 'utf8'))
  return initializeApp({ credential: cert(key), projectId }, projectId)
}

async function main() {
  const newApp = appFor('maani-apps')
  const newAuth = getAuth(newApp)

  for (const [oldProject, tenantId] of Object.entries(TENANTS)) {
    const oldAuth = getAuth(appFor(oldProject))
    const users = await oldAuth.listUsers()

    for (const user of users.users) {
      const password = PASSWORDS[user.email]
      if (!password) {
        console.log(`${user.email}: no password given, skipped`)
        continue
      }

      const tenantAuth = newAuth.tenantManager().authForTenant(tenantId)
      try {
        await tenantAuth.createUser({
          uid: user.uid,
          email: user.email,
          password,
          emailVerified: user.emailVerified,
          disabled: user.disabled,
        })
        console.log(`${user.email}: made in ${tenantId} with uid ${user.uid}`)
      } catch (e) {
        if (/already exists/i.test(String(e && e.message))) {
          // It is already there, so only the password and the uid are checked.
          await tenantAuth.updateUser(user.uid, { password, emailVerified: user.emailVerified })
          console.log(`${user.email}: already in ${tenantId}, password set`)
        } else {
          console.log(`${user.email}: FAILED: ${e && e.message}`)
        }
      }
    }
  }

  console.log('')
  for (const tenantId of Object.values(TENANTS)) {
    const tenantAuth = newAuth.tenantManager().authForTenant(tenantId)
    const users = await tenantAuth.listUsers()
    console.log(`${tenantId}: ${users.users.map((u) => `${u.email} (${u.uid})`).join(', ') || 'empty'}`)
  }
}

main().catch((e) => {
  process.stderr.write(String(e && e.message ? e.message : e))
  process.exit(1)
})
