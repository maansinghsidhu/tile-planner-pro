import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { GoogleAuth } from 'google-auth-library'
import { setStudio } from './entitlement'
import { TENANT_ID, adminDb } from './admin'

/**
 * The purchase is checked here, and the entitlement is granted here.
 *
 * The client cannot grant itself the Studio: the rules refuse to let it
 * write the entitlement, and this function writes it through the Admin SDK,
 * which bypasses the rules. So the entitlement is only given for a purchase
 * that Google says was paid for.
 *
 * The check is made with the Play Developer API. The service account that
 * runs the functions has to be invited in the Play Console with **View
 * financial data** and **Manage orders and subscriptions**, and it has to be
 * linked to the app in the Play Console.
 */

/** The product the app sells. */
const PRODUCT_ID = 'studio_lifetime'

/** The package the purchase was made for. */
const PACKAGE_NAME = 'app.tileplanner.pro'

/** The scope the Play Developer API needs. */
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher'

/** A purchase the store made. */
interface Purchase {
  /** The purchase token Google gave. */
  purchaseToken: string
  /** The product that was bought. */
  productId: string
  /** When the purchase was made, in milliseconds. */
  purchaseTime?: number
  /** The order the purchase belongs to. */
  orderId?: string
}

/**
 * Check a purchase with Google Play.
 *
 * The Play Developer API answers with the purchase it holds for the token.
 * If the token is not one Google knows about, there is no purchase.
 */
async function verifyWithGoogle(purchase: Purchase): Promise<boolean> {
  const auth = new GoogleAuth({ scopes: [SCOPE] })
  const client = await auth.getClient()
  const url =
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}` +
    `/purchases/products/${purchase.productId}/tokens/${purchase.purchaseToken}`

  const response = await client.request({ url, method: 'GET' })
  const body = response.data as {
    purchaseState?: number
    consumptionState?: number
    orderId?: string
    purchaseTimeMillis?: string
  }

  // 0 is PURCHASED. A pending purchase (1) has not been paid for yet.
  if (body.purchaseState !== 0) return false
  // A consumed purchase (1) has been used and is not a fresh one.
  if (body.consumptionState === 1) return false

  return true
}

/**
 * A purchase was made.
 *
 * The client sends the purchase the store gave it. It is checked here, and
 * only then is the Studio turned on for the account.
 */
export const tileVerifyPurchase = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to buy the Studio.')
  }
  if (request.auth.token.firebase?.tenant !== TENANT_ID) {
    throw new HttpsError('permission-denied', 'Account belongs to a different tenant.')
  }

  const purchase = request.data as Partial<Purchase> | undefined
  if (!purchase || typeof purchase.purchaseToken !== 'string' || !purchase.purchaseToken) {
    throw new HttpsError('invalid-argument', 'The purchase did not come through.')
  }
  if (purchase.productId !== PRODUCT_ID) {
    throw new HttpsError('invalid-argument', 'That is not the product this app sells.')
  }

  let good: boolean
  try {
    good = await verifyWithGoogle(purchase as Purchase)
  } catch (e) {
    console.error('The purchase could not be checked', e)
    throw new HttpsError('internal', 'The purchase could not be checked. Try again in a moment.')
  }

  if (!good) {
    throw new HttpsError('failed-precondition', 'That purchase was not found.')
  }

  // The entitlement is written here, through the Admin SDK, so the client
  // cannot write it and the rules do not have to be trusted for it.
  await setStudio(request.auth.uid, true)

  // A record of what was bought, so it can be shown and checked later.
  const orderId = purchase.orderId ?? purchase.purchaseToken
  await adminDb
    .collection('users')
    .doc(request.auth.uid)
    .collection('purchases')
    .doc(orderId)
    .set(
      {
        productId: purchase.productId,
        purchaseToken: purchase.purchaseToken,
        orderId,
        boughtAt: Date.now(),
      },
      { merge: true },
    )

  return { ok: true, studio: true }
})
