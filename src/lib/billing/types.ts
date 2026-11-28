/**
 * Buying something.
 *
 * The app does not know whether it is talking to a store or to the mock.
 * That is the point: the purchase flow can be built and demonstrated
 * without a store account, a published product, or a phone.
 */

export interface BillingProduct {
  id: string
  title: string
  description: string
  /** The price as the store shows it, for example "$24.99". */
  price: string
  currency: string
}

export interface BillingPurchase {
  productId: string
  /** The proof of the sale. */
  purchaseToken: string
  orderId: string | null
  /** Whether the store has already been told the purchase was taken. */
  acknowledged: boolean
}

export interface BillingService {
  /** Whether a store is there to talk to. */
  connect(): Promise<boolean>
  /** What the products cost. */
  queryProducts(productIds: string[]): Promise<BillingProduct[]>
  /** Buy one. */
  purchase(productId: string): Promise<BillingPurchase>
  /** Tell the store the purchase was taken, so it is not refunded. */
  acknowledge(purchaseToken: string, productId: string): Promise<boolean>
  /** What this account has already bought. */
  restore(productIds: string[]): Promise<BillingPurchase[]>
}
