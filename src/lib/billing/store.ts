import type { BillingProduct, BillingPurchase, BillingService } from './types'

/**
 * The store.
 *
 * Which store has not been decided yet, so this says so plainly rather than
 * pretending. The real one drops in here and nothing else changes: the flow,
 * the queue and the screen all talk to the `BillingService` interface.
 */

export const storeBilling: BillingService = {
  async connect() {
    return false
  },

  async queryProducts(_productIds: string[]): Promise<BillingProduct[]> {
    return []
  },

  async purchase(_productId: string): Promise<BillingPurchase> {
    throw new Error('There is no store to buy from yet.')
  },

  async acknowledge(_purchaseToken: string, _productId: string) {
    return false
  },

  async restore(_productIds: string[]): Promise<BillingPurchase[]> {
    return []
  },
}
