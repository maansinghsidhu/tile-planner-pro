import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

/**
 * The admin side.
 *
 * Nothing here is a secret: the function's own service account provides the
 * credentials, and everything the functions read or write is in Firestore.
 */

const app = initializeApp()

export const adminAuth = getAuth(app)

/**
 * The tenant that holds this app's accounts.
 *
 * The project is shared with the other two apps, and each app has its own
 * tenant, so a user lookup has to say which pool it is looking in.
 */
export const TENANT_ID = process.env.FIREBASE_TENANT_ID ?? 'tile-planner-r1hsz'

/** The Auth for this app's own users. */
export const tenantAuth = adminAuth.tenantManager().authForTenant(TENANT_ID)

/**
 * The database that holds this app's data.
 *
 * It is a named database, not the default one, so this app's `users`
 * collection is not the one the other two apps use.
 */
export const adminDb = getFirestore(app, 'tile')

export const PROJECT_ID =
  process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'maani-apps'

export const REGION = 'us-central1'
