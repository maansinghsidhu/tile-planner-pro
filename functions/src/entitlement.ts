import { adminDb, tenantAuth } from './admin'
import { limitsFor, readMode, type TierMode } from './tier'

/**
 * What is unlocked, decided on the server.
 *
 * The tier is a mode in a Firestore document, so switching it on or off is a
 * data change and not a release. Nothing about the physics is behind it: the
 * calculator, the drawing and the counting all stay free.
 */

export type { TierMode }

/** Where the mode is kept. */
const CONFIG_COLLECTION = 'config'
const CONFIG_DOC = 'tier'

/** How long a read of the mode is kept for. */
const MODE_CACHE_MS = 60_000

let cached: { mode: TierMode; at: number } | null = null

/**
 * The mode the app is running in.
 */
export async function getMode(): Promise<TierMode> {
  if (cached && Date.now() - cached.at < MODE_CACHE_MS) return cached.mode
  try {
    const snap = await adminDb.collection(CONFIG_COLLECTION).doc(CONFIG_DOC).get()
    const mode = readMode(snap.data()?.mode)
    cached = { mode, at: Date.now() }
    return mode
  } catch {
    return 'all-free'
  }
}

/** Forget the mode, so the next read goes to Firestore. */
export function forgetMode(): void {
  cached = null
}

/**
 * Whether an account may use the AI.
 *
 * In `all-free` mode everybody may, and no account is needed. In the other
 * modes the account has to be signed in and the entitlement has to be on.
 */
export async function mayUseCloudAI(uid: string | undefined): Promise<boolean> {
  const mode = await getMode()
  if (mode === 'all-free') return true
  if (!uid) return false

  if (mode === 'staff-only') {
    try {
      const user = await tenantAuth.getUser(uid)
      const staff = user.customClaims?.staff
      return staff === true || staff === 'true'
    } catch {
      return false
    }
  }

  try {
    const snap = await adminDb.collection('users').doc(uid).get()
    return snap.data()?.studio === true
  } catch {
    return false
  }
}

/**
 * Turn the entitlement on or off.
 *
 * Only the Admin SDK writes it, which bypasses the rules entirely.
 */
export async function setStudio(uid: string, on: boolean): Promise<void> {
  await adminDb.collection('users').doc(uid).set({ studio: on }, { merge: true })
}

/** What the app is allowed to do, for a signed-in account. */
export interface Entitlement {
  mode: TierMode
  studio: boolean
  projectLimit: number
  syncAllowed: boolean
  cloudAI: boolean
  render: boolean
}

/**
 * The entitlement for an account.
 *
 * A signed-out account gets the free behaviour, because the calculator and
 * the drawing do not need an account.
 */
export async function entitlementFor(uid: string | undefined): Promise<Entitlement> {
  const mode = await getMode()
  const limits = limitsFor(mode)
  if (mode === 'all-free') {
    return {
      mode,
      studio: true,
      projectLimit: limits.projectLimit,
      syncAllowed: true,
      cloudAI: true,
      render: true,
    }
  }
  if (!uid) {
    return {
      mode,
      studio: false,
      projectLimit: limits.projectLimit,
      syncAllowed: false,
      cloudAI: false,
      render: false,
    }
  }
  const studio = await mayUseCloudAI(uid)
  return {
    mode,
    studio,
    projectLimit: studio ? 100 : limits.projectLimit,
    syncAllowed: studio || limits.syncAllowed,
    cloudAI: studio,
    render: studio,
  }
}
