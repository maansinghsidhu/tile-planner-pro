import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { storeBilling, STORE_PRODUCT_ID } from './store'
import type { BillingPurchase } from './types'

/**
 * Buying the Studio.
 *
 * The purchase is made through the store, and then the server is told about
 * it. The server checks it with Google, and only then does the Studio open.
 * So a purchase that did not happen cannot open anything.
 */

const verifyFn = httpsCallable<Record<string, unknown>, { ok: boolean; studio: boolean }>(
  functions,
  'tileVerifyPurchase',
)

/** Whether the store is there to talk to. */
export async function connectStore(): Promise<boolean> {
  try {
    return await storeBilling.connect()
  } catch {
    return false
  }
}

/** What the Studio costs, and what it is called. */
export async function studioProduct() {
  const products = await storeBilling.queryProducts([STORE_PRODUCT_ID])
  return products[0] ?? null
}

/**
 * Buy the Studio.
 *
 * Returns the purchase when it went through, and throws when it did not.
 */
export async function buyStudio(): Promise<BillingPurchase> {
  const purchase = await storeBilling.purchase(STORE_PRODUCT_ID)

  // The purchase is only real once the server has checked it. If the server
  // says no, the Studio stays shut.
  await verifyFn({
    purchaseToken: purchase.purchaseToken,
    productId: purchase.productId,
    orderId: purchase.orderId,
  })

  return purchase
}

/**
 * Give back a purchase that was made before, on this phone or another one.
 *
 * The server is asked about it again, so the Studio opens on a phone that
 * has never seen the purchase.
 */
export async function restoreStudio(): Promise<boolean> {
  const purchases = await storeBilling.restore([STORE_PRODUCT_ID])
  if (purchases.length === 0) return false

  await verifyFn({
    purchaseToken: purchases[0].purchaseToken,
    productId: purchases[0].productId,
    orderId: purchases[0].orderId,
  })
  return true
}
