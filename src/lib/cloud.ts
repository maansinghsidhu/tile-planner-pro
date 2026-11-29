import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { entitlementsFrom, FREE_ENTITLEMENTS, type Entitlements } from './entitlements'

/**
 * Thin, typed wrappers around the Cloud Functions this app calls.
 *
 * Everything that talks to the server goes through here, so the request and
 * response shapes live in one place.
 */

const entitlementFn = httpsCallable<Record<string, never>, unknown>(functions, 'tileGetEntitlement')

/**
 * What this account may do.
 *
 * The server is asked even when nobody is signed in, because the answer
 * depends on the tier and not only on the account. A failure gets the free
 * answer: a network problem must not lock somebody out of the calculator.
 */
export async function fetchEntitlement(): Promise<Entitlements> {
  try {
    const res = await entitlementFn({})
    return entitlementsFrom(res.data)
  } catch {
    return FREE_ENTITLEMENTS
  }
}
