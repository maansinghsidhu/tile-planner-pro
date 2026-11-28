/**
 * How the app is running.
 *
 * These are the pure parts: what a mode means and what it opens. They are
 * kept apart from the Firestore reading so they can be tested without a
 * network.
 */

export type TierMode = 'all-free' | 'subscribers' | 'staff-only'

/** What a mode opens and closes. */
export interface TierLimits {
  /** How many projects the account may keep on this device. */
  projectLimit: number
  /** Whether the projects may be synced to the cloud. */
  syncAllowed: boolean
  /** Whether the AI on the server may be used. */
  cloudAI: boolean
}

/**
 * The limits for each mode.
 *
 * `all-free` opens everything, because that is where the app is today.
 * `subscribers` closes the AI, the cloud sync and the extra projects.
 */
export const LIMITS: Record<TierMode, TierLimits> = {
  'all-free': { projectLimit: 100, syncAllowed: true, cloudAI: true },
  subscribers: { projectLimit: 3, syncAllowed: false, cloudAI: false },
  'staff-only': { projectLimit: 100, syncAllowed: true, cloudAI: false },
}

/** The limits for a mode. */
export function limitsFor(mode: TierMode): TierLimits {
  return LIMITS[mode]
}

/** Whether a value is one of the modes. */
export function isMode(value: unknown): value is TierMode {
  return value === 'all-free' || value === 'subscribers' || value === 'staff-only'
}

/**
 * Read a mode out of a document, failing open.
 *
 * A document that is missing, unreadable or nonsense means everything is
 * free. Failing open matters: a mistyped configuration must not lock
 * everybody out of an app that worked a minute ago.
 */
export function readMode(value: unknown): TierMode {
  return isMode(value) ? value : 'all-free'
}
