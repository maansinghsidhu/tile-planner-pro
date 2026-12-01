/**
 * What is unlocked.
 *
 * The answer comes from the server, because the client is never allowed to be
 * the authority: a flag in the JavaScript can be edited by anyone who opens
 * it. The server decides, and the app is told.
 *
 * For local QA without Google Play Billing or editing Firestore `config/tier`,
 * a local preview override lets both Free and Pro/Studio tiers be exercised
 * in the UI while keeping server-side checks intact.
 *
 * Nothing about the physics is behind any of this. The calculator, the
 * drawing, the printable sheet and the counting the phone does itself are all
 * free, because every published tile calculator in this category is free and
 * the ones with the best numbers are the ones people trust.
 */

export type TierMode = 'all-free' | 'subscribers' | 'staff-only'
export type TierPreview = 'live' | 'free' | 'pro'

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

export const TIER_PREVIEW_STORAGE_KEY = 'tpp.tierPreview.v1'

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

export const PREVIEW_FREE_ENTITLEMENTS: Entitlements = {
  mode: 'subscribers',
  cloudAI: false,
  render: false,
  studio: false,
  projectLimit: 3,
  syncAllowed: false,
}

export const PREVIEW_PRO_ENTITLEMENTS: Entitlements = {
  mode: 'subscribers',
  cloudAI: true,
  render: true,
  studio: true,
  projectLimit: 100,
  syncAllowed: true,
}

export function readStoredTierPreview(): TierPreview {
  try {
    if (typeof localStorage === 'undefined') return 'live'
    const raw = localStorage.getItem(TIER_PREVIEW_STORAGE_KEY)
    return raw === 'free' || raw === 'pro' ? raw : 'live'
  } catch {
    return 'live'
  }
}

export function writeStoredTierPreview(preview: TierPreview): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(TIER_PREVIEW_STORAGE_KEY, preview)
  } catch {
    // Storage can be unavailable in private mode, which is not fatal.
  }
}

export function applyTierPreview(server: Entitlements, preview: TierPreview): Entitlements {
  if (preview === 'free') return PREVIEW_FREE_ENTITLEMENTS
  if (preview === 'pro') return PREVIEW_PRO_ENTITLEMENTS
  return server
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
