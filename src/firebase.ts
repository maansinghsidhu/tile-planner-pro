import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  getAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from 'firebase/firestore'
import {
  connectFunctionsEmulator,
  getFunctions,
  type Functions,
} from 'firebase/functions'

/**
 * Firebase project: maani-apps.
 *
 * Tile Planner Pro shares the project with Fence Planner Pro and Footprint,
 * but it has its own tenant for signing in and its own database for its data,
 * so the three apps do not see each other's accounts or each other's work.
 *
 * The Web API key is a browser key restricted to Firebase's own APIs, which
 * is what the client SDK expects. Values come from VITE_ vars so the build
 * can target a different project without a code change.
 */
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyAdnsM_DTl-pDqzGB0AnvA-mMAvdH2DgmQ',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'maani-apps.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'maani-apps',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'maani-apps.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '873321321204',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ?? '1:873321321204:web:a41be633048c8f2d21c4a1',
}

/** The tenant that holds this app's accounts. */
const TENANT_ID = import.meta.env.VITE_FIREBASE_TENANT_ID ?? 'tile-planner-r1hsz'

/** The database that holds this app's data. */
const DATABASE_ID = 'tile'

export const app: FirebaseApp = initializeApp(firebaseConfig)

/**
 * On Android and iOS user agents Firebase Auth eagerly opens its Google
 * sign-in iframe while it starts up, because that is how it picks up a
 * redirect that came back from Google. The iframe needs gapi.iframes, which
 * can take a very long time to load inside a WebView, and Firebase delays
 * telling the app who is signed in until it settles. That left the account
 * page stuck on "Loading..." on Android.
 *
 * We only use the popup flow, never a redirect, so nothing is lost by
 * waiting until the user actually taps "Continue with Google".
 */
const resolverClass = browserPopupRedirectResolver as unknown as {
  prototype?: Record<string, unknown>
}
if (resolverClass?.prototype) {
  Object.defineProperty(resolverClass.prototype, '_shouldInitProactively', {
    get: () => false,
    configurable: true,
  })
}

export const auth: Auth = getAuth(app)

/**
 * The tenant is this app's own user pool.
 *
 * It is set here, on the Auth instance, and every sign-in and sign-up request
 * carries it. The SDK does not remember the tenant across a reload, so it has
 * to be set every time the app starts, which is what this does.
 */
auth.tenantId = TENANT_ID

/**
 * The database is this app's own store, so this app's `users` collection is
 * not the one the other two apps use.
 */
export const db: Firestore = getFirestore(app, DATABASE_ID)
export const functions: Functions = getFunctions(app, 'us-central1')

export const IS_EMULATOR = import.meta.env.VITE_USE_EMULATORS === '1'

if (IS_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
