import { initializeApp, type FirebaseApp } from 'firebase/app'
import { browserPopupRedirectResolver, getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getFunctions, type Functions } from 'firebase/functions'

/**
 * Firebase project: app2-3b1ce.
 *
 * The Web API key is a browser key restricted to Firebase's own APIs, which
 * is what the client SDK expects. Values come from VITE_ vars so the build
 * can target a different project without a code change.
 */
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyBIZ8YIK0KCWtrlTNDETyAKq8aqr2_5-UM',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'app2-3b1ce.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'app2-3b1ce',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'app2-3b1ce.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '605333703962',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ?? '1:605333703962:web:ff624619ad1166f3b070a3',
}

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
  prototype: Record<string, unknown>
}
Object.defineProperty(resolverClass.prototype, '_shouldInitProactively', {
  get: () => false,
  configurable: true,
})

export const auth: Auth = getAuth(app)
export const db: Firestore = getFirestore(app)
export const functions: Functions = getFunctions(app, 'us-central1')

export const PROJECT_ID = firebaseConfig.projectId
export const FIREBASE_REGION = 'us-central1'
export const IS_EMULATOR = import.meta.env.VITE_USE_EMULATORS === '1'
