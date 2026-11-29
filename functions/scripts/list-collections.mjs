/**
 * List what is in Firestore for this project.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=path\to\service-account.json node scripts/list-collections.mjs
 */
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

initializeApp()
const db = getFirestore()

const collections = await db.listCollections()
for (const c of collections) {
  const snapshot = await c.get()
  console.log(`${c.path}: ${snapshot.size} documents`)
  for (const doc of snapshot.docs.slice(0, 3)) {
    console.log(`   ${doc.id}: ${JSON.stringify(doc.data()).slice(0, 200)}`)
    const sub = await doc.ref.listCollections()
    for (const s of sub) {
      const sDocs = await s.get()
      console.log(`      ${s.path}: ${sDocs.size}`)
      for (const d of sDocs.docs.slice(0, 5)) {
        console.log(`         ${d.id}: ${JSON.stringify(d.data()).slice(0, 200)}`)
      }
    }
  }
}
