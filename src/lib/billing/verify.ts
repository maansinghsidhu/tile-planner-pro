import { backend } from '@backend'
import type { BillingPurchase } from './types'

export const STORE_PRODUCT_ID = 'studio_lifetime'

export async function connectStore(): Promise<boolean> {
  return backend.connectStore()
}

export async function studioProduct() {
  const products = await backend.queryStudioProducts([STORE_PRODUCT_ID])
  return products[0] ?? null
}

export async function buyStudio(): Promise<BillingPurchase> {
  return backend.buyStudio(STORE_PRODUCT_ID)
}

export async function restoreStudio(): Promise<boolean> {
  return backend.restoreStudio(STORE_PRODUCT_ID)
}
