import type { BillingProduct, BillingPurchase, BillingService } from './types'

/**
 * A stand-in for the store.
 *
 * It fakes a purchase and it **never grants the entitlement**. The
 * entitlement is the server's to give, and the server can only give it for a
 * purchase it has verified, so a mock that granted it would hand the paid
 * features out for nothing.
 */

const MOCK_TOKEN_PREFIX = 'mock-token-'

const MOCK_PRODUCT: BillingProduct = {
  id: 'studio_lifetime',
  title: 'Tile Planner Studio',
  description: 'One time purchase, no subscription.',
  price: '$24.99',
  currency: 'USD',
}

export const mockBilling: BillingService = {
  async connect() {
    return true
  },

  async queryProducts(_productIds: string[]) {
    return _productIds.includes(MOCK_PRODUCT.id) ? [MOCK_PRODUCT] : []
  },

  async purchase(productId: string): Promise<BillingPurchase> {
    return {
      productId,
      purchaseToken: `${MOCK_TOKEN_PREFIX}${Date.now().toString(36)}`,
      orderId: 'MOCK-ORDER-000',
      acknowledged: false,
    }
  },

  async acknowledge() {
    return true
  },

  async restore() {
    return []
  },
}
