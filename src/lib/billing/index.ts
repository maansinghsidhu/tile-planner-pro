import { storeBilling } from './store'
import type { BillingService } from './types'

/**
 * The billing service.
 *
 * The store is Google Play, through RevenueCat. The purchase is made there
 * and the server is told about it, so the entitlement is only ever given for
 * a purchase Google says was paid for.
 *
 * The interface it is behind is the same one the mock used to sit behind, so
 * the flow, the screen and the server all talk to it the same way.
 */

export const BILLING_PRODUCTS = { studio: 'studio_lifetime' } as const

export const billingService: BillingService = storeBilling

export * from './types'
export { storeBilling }
