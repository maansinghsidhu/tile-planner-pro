import { Capacitor } from '@capacitor/core'
import {
  Purchases,
  LOG_LEVEL,
  PRODUCT_CATEGORY,
  type CustomerInfo,
} from '@revenuecat/purchases-capacitor'
import type { BillingPurchase, BillingService } from './types'

/**
 * Google Play, through RevenueCat.
 *
 * RevenueCat sits between the app and the store: it does the purchase flow,
 * it checks the receipt with Google, and it keeps the entitlements. The app
 * does not have to know about the store's purchase tokens.
 *
 * The one thing the app has to do is tell RevenueCat who the user is, and
 * that is the Firebase uid. So a purchase follows the account: it is on the
 * same phone when the user signs out and signs back in, and it is the same
 * purchase on another phone.
 *
 * **The purchase never grants the entitlement by itself.** The server is the
 * one that grants it, and only for a purchase it has checked. See
 * `src/lib/billing/verify.ts` for the call that does it.
 */

/** The entitlement the app asks about. Set up in the RevenueCat dashboard. */
const ENTITLEMENT = 'studio'

/** The product the app sells. Set up in the Play Console and in RevenueCat. */
const PRODUCT_ID = 'studio_lifetime'

/** Whether the store is there to talk to. */
let connected = false

/** The uid of the signed-in account, so the purchase follows it. */
let currentUid: string | null = null

function apiKey(): string {
  const key = import.meta.env.VITE_REVENUECAT_API_KEY
  if (!key) {
    throw new Error('The store is not set up in this build.')
  }
  return key
}

/**
 * Whether the app is running on a device that has a store.
 *
 * The browser has no store, so the purchase flow is only on the phone.
 */
function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

/** What a purchase looks like to the rest of the app. */
function toPurchase(productId: string, transactionId: string): BillingPurchase {
  return {
    productId,
    // The transaction id is the proof of the sale. The server checks it
    // against the store, which checks it against Google.
    purchaseToken: transactionId,
    orderId: transactionId,
    acknowledged: true,
  }
}

export const storeBilling: BillingService = {
  async connect() {
    if (!isNative()) return false
    if (connected) return true

    await Purchases.configure({ apiKey: apiKey() })
    if (import.meta.env.DEV) {
      await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG })
    }

    // The account, when there is one. The uid is the app user id, so the
    // purchase belongs to the Firebase account and not to the phone.
    if (currentUid) {
      await Purchases.logIn({ appUserID: currentUid })
    }
    connected = true
    return true
  },

  async queryProducts(productIds: string[]) {
    if (!isNative() || !connected) return []
    try {
      const { products } = await Purchases.getProducts({
        productIdentifiers: productIds,
        // The Studio is a one-time purchase, not a subscription.
        type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
      })
      return products.map((product) => ({
        id: product.identifier,
        title: product.title,
        description: product.description,
        // The store has already written the price the way it should be read,
        // with the currency sign on it.
        price: product.priceString,
        currency: product.currencyCode,
      }))
    } catch {
      return []
    }
  },

  async purchase(productId: string): Promise<BillingPurchase> {
    if (!isNative() || !connected) {
      throw new Error('The store is not available on this device.')
    }

    const { products } = await Purchases.getProducts({
      productIdentifiers: [productId],
      type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    })
    const product = products[0]
    if (!product) {
      throw new Error('That product is not on sale.')
    }

    let result
    try {
      result = await Purchases.purchaseStoreProduct({ product })
    } catch (e) {
      // The user closed the sheet. That is not an error to shout about.
      if (isUserCancelled(e)) {
        throw new Error('The purchase was cancelled.', { cause: e })
      }
      throw e
    }

    // The purchase only counts if the entitlement says so. A purchase that
    // did not grant it is not a purchase.
    if (!hasStudio(result.customerInfo)) {
      throw new Error('The purchase did not go through. Please try again.')
    }

    return toPurchase(productId, result.transaction.transactionIdentifier)
  },

  async acknowledge() {
    // RevenueCat acknowledges the purchase with the store itself, so there is
    // nothing to do here. The server checks the entitlement rather than the
    // acknowledgement.
    return true
  },

  async restore(productIds: string[]) {
    if (!isNative() || !connected) return []
    try {
      const { customerInfo } = await Purchases.restorePurchases()
      if (!hasStudio(customerInfo)) return []

      return customerInfo.nonSubscriptionTransactions
        .filter((one) => productIds.includes(one.productIdentifier))
        .map((one) => toPurchase(one.productIdentifier, one.transactionIdentifier))
    } catch {
      return []
    }
  },
}

/** Whether the account has the Studio. */
export function hasStudio(customerInfo: CustomerInfo): boolean {
  const entitlements = Object.values(customerInfo.entitlements ?? {})
  return entitlements.some(
    (one) => one.identifier === ENTITLEMENT && one.isActive === true,
  )
}

/**
 * Tell the store who the user is.
 *
 * The purchase follows the account, so this is called when the account
 * changes. It is what makes a purchase the same on two phones.
 */
export async function setStoreAccount(uid: string | null): Promise<void> {
  currentUid = uid
  if (!isNative() || !connected) return
  try {
    if (uid) {
      await Purchases.logIn({ appUserID: uid })
    } else {
      await Purchases.logOut()
    }
  } catch {
    // A store that will not take the id is not worth breaking the app over.
  }
}

/** The product the app sells. */
export { PRODUCT_ID as STORE_PRODUCT_ID, ENTITLEMENT as STORE_ENTITLEMENT }

/** Whether an error is the user closing the purchase sheet. */
function isUserCancelled(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e)
  return /cancel/i.test(message)
}
