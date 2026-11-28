import { mockBilling } from './mock'
import { storeBilling } from './store'
import type { BillingService } from './types'

/**
 * The billing service.
 *
 * Which one is in use is a switch, so the flow can be demonstrated without a
 * store account. The mock is only ever in a development build, and the
 * release guard proves it.
 */

export const BILLING_PRODUCTS = { studio: 'studio_lifetime' } as const

/** Whether the mock is in use. */
export const MOCK_BILLING = import.meta.env.DEV && import.meta.env.VITE_MOCK_BILLING === '1'

export const billingService: BillingService = MOCK_BILLING ? mockBilling : storeBilling

export * from './types'
export { mockBilling, storeBilling }
