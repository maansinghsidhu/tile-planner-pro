/**
 * What is unlocked.
 *
 * The answer comes from the server, because the client is never allowed to be
 * the authority: a flag in the JavaScript can be edited by anyone who opens
 * it. The server decides, and the app is told.
 *
 * Nothing about the physics is behind any of this. The calculator, the
 * drawing, the printable sheet and the counting the phone does itself are all
 * free, because every published tile calculator in this category is free and
 * the ones with the best numbers are the ones people trust.
 */

export type TierMode = 'all-free' | 'subscribers' | 'staff-only'

export interface Entitlements {
  /** How the app is running. */
  mode: TierMode
  /** Whether the AI on the server may be used. */
  cloudAI: boolean
  /** Whether the photorealistic render may be used. It is the expensive one. */
  render: boolean
  /** Whether the account is a subscriber. */
  studio: boolean
  /** How many projects may be kept on this device. */
  projectLimit: number
  /** Whether the projects may be synced to the cloud. */
  syncAllowed: boolean
}

/**
 * What somebody who is not signed in gets.
 *
 * The calculator and the drawing do not need an account, so they are free
 * whoever is asking.
 */
export const FREE_ENTITLEMENTS: Entitlements = {
  mode: 'all-free',
  cloudAI: true,
  render: true,
  studio: true,
  projectLimit: 100,
  syncAllowed: true,
}

/**
 * Read the server's answer defensively.
 *
 * The server sends it, but it is still a message over a wire.
 */
export function entitlementsFrom(raw: unknown): Entitlements {
  const data = (raw ?? {}) as Partial<Entitlements>
  const mode: TierMode =
    data.mode === 'subscribers' || data.mode === 'staff-only' || data.mode === 'all-free'
      ? data.mode
      : 'all-free'

  const limit = Number(data.projectLimit)
  return {
    mode,
    cloudAI: data.cloudAI === true,
    render: data.render === true,
    studio: data.studio === true,
    projectLimit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 100,
    syncAllowed: data.syncAllowed === true,
  }
}
