import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

/**
 * The admin side.
 *
 * Nothing here is a secret: the function's own service account provides the
 * credentials, and everything the functions read or write is in Firestore.
 */

initializeApp()

export const adminDb = getFirestore()
export const adminAuth = getAuth()

export const PROJECT_ID =
  process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'app2-3b1ce'

export const REGION = 'us-central1'

/** Keep a profile document for each signed-in user. */
export async function ensureUserDoc(
  uid: string,
  email: string | undefined,
  displayName: string | undefined,
): Promise<void> {
  const ref = adminDb.collection('users').doc(uid)
  const existing = await ref.get()
  const payload = {
    email: email ?? existing.get('email') ?? null,
    displayName: displayName ?? existing.get('displayName') ?? null,
    lastSeenAt: FieldValue.serverTimestamp(),
    ...(existing.exists ? {} : { createdAt: Timestamp.now() }),
  }
  await ref.set(payload, { merge: true })
}
