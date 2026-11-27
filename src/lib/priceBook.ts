import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/firebase'

/**
 * The user's own price book.
 *
 * Every price in the guide is a range with a source and a date. A user who
 * buys from a different supplier replaces those ranges with their own, and
 * the estimate uses the user's numbers instead of the guide's.
 *
 * The book is stored twice: on the device, so it works offline, and in the
 * user's own document in the cloud, so it follows them to another device.
 */

/** One price the user set themselves. */
export interface PriceOverride {
  low: number
  high: number
  /** When the user last changed this price, in milliseconds. */
  updatedAt: number
}

/** Every price the user has changed, keyed by price book id. */
export type PriceOverrides = Record<string, PriceOverride>

const LOCAL_KEY = 'tpp.priceOverrides.v1'

/**
 * A price the user can actually use.
 *
 * A price below zero is a mistake, and a high below the low would invert the
 * range and quietly understate the estimate.
 */
export function isValidOverride(low: number, high: number): boolean {
  return (
    Number.isFinite(low) && Number.isFinite(high) && low >= 0 && high >= low && high > 0
  )
}

function readLocal(): PriceOverrides {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PriceOverrides
    if (!parsed || typeof parsed !== 'object') return {}
    const clean: PriceOverrides = {}
    for (const [id, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue
      const { low, high, updatedAt } = value as Partial<PriceOverride>
      if (typeof low !== 'number' || typeof high !== 'number') continue
      clean[id] = { low, high, updatedAt: typeof updatedAt === 'number' ? updatedAt : 0 }
    }
    return clean
  } catch {
    return {}
  }
}

/** The price book stored on this device. */
export function loadLocalPriceBook(): PriceOverrides {
  return readLocal()
}

/** Keep the price book on this device. */
export function saveLocalPriceBook(prices: PriceOverrides): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prices))
  } catch {
    /* storage can be unavailable in private mode - not fatal */
  }
}

/**
 * Combine the price book on this device with the one in the cloud.
 *
 * Each price is merged on its own, newest wins, so a price changed on the
 * phone and a different price changed on the laptop both survive.
 */
export function mergeOverrides(local: PriceOverrides, cloud: PriceOverrides): PriceOverrides {
  const merged: PriceOverrides = { ...local }
  for (const [id, override] of Object.entries(cloud)) {
    const mine = merged[id]
    if (!mine || override.updatedAt >= mine.updatedAt) merged[id] = override
  }
  return merged
}

/** True when two books hold the same prices at the same times. */
export function sameOverrides(a: PriceOverrides, b: PriceOverrides): boolean {
  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)
  if (aKeys.length !== bKeys.length) return false
  return aKeys.every(
    (id) =>
      b[id] !== undefined &&
      b[id].low === a[id].low &&
      b[id].high === a[id].high &&
      b[id].updatedAt === a[id].updatedAt,
  )
}

/**
 * The price book in the cloud.
 *
 * It lives in a field on the user's own document, which the Firestore rules
 * already allow the owner to write.
 */
export async function loadCloudPriceBook(uid: string): Promise<PriceOverrides> {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return {}
  const data = snap.data() as { priceBook?: { prices?: PriceOverrides } }
  return data.priceBook?.prices ?? {}
}

/** Put the price book in the cloud so it follows the account. */
export async function saveCloudPriceBook(uid: string, prices: PriceOverrides): Promise<void> {
  await setDoc(
    doc(db, 'users', uid),
    { priceBook: { prices, updatedAt: Date.now() } },
    { merge: true },
  )
}
