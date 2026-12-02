import { Capacitor } from '@capacitor/core'
import {
  Purchases,
  LOG_LEVEL,
  PRODUCT_CATEGORY,
  type CustomerInfo,
} from '@revenuecat/purchases-capacitor'
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import {
  RecentLoginRequiredError,
  type AuthUserSummary,
  type BackendAdapter,
  type PriceOverrides,
  type SavedProject,
} from '@/backend/types'
import { capHistory } from '@/lib/ai/advisorCore'
import { normaliseDesign, normaliseRoom, normaliseTile, patternIds, tileIds } from '@/lib/ai/studioCore'
import type {
  AdvisorAnswer,
  AdvisorMessage,
  DesignAnswer,
  RenderResult,
  RoomReading,
  TileReading,
} from '@/lib/ai/types'
import type { BillingPurchase } from '@/lib/billing/types'
import { entitlementsFrom, FREE_ENTITLEMENTS } from '@/lib/entitlements'
import {
  FIREBASE_TENANT_ID,
  FIRESTORE_DATABASE_ID,
  auth,
  db,
  functions,
  isFirebaseConfigured,
} from './firebase'
import { isNativePlatform, signInWithGoogleNative } from './googleNative'
import { friendlyAuthError } from './authErrors'

const RECENT_LOGIN_MAX_AGE_MS = 5 * 60 * 1000
const STORE_ENTITLEMENT = 'studio'
const STORE_PRODUCT_ID = 'studio_lifetime'

let storeConnected = false
let currentUid: string | null = null

function requireAuth(): Auth {
  if (!auth) {
    throw new Error('Cloud sign-in is unavailable in offline mode.')
  }
  return auth
}

function requireDb(): Firestore {
  if (!db) {
    throw new Error('Cloud sync is unavailable in offline mode.')
  }
  return db
}

function toUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    providerIds: (user.providerData ?? []).map((p) => p.providerId).filter(Boolean),
    lastSignInTime: user.metadata?.lastSignInTime,
  }
}

export function isRequiresRecentLoginError(err: unknown): boolean {
  if (err instanceof RecentLoginRequiredError) return true
  if (typeof err === 'object' && err !== null && 'code' in err) {
    if ((err as { code?: unknown }).code === 'auth/requires-recent-login') {
      return true
    }
  }
  const message = err instanceof Error ? err.message : ''
  return message.includes('auth/requires-recent-login')
}

async function getLastAuthTimestampMs(user: User): Promise<number | null> {
  if (typeof user.getIdTokenResult === 'function') {
    try {
      const tokenResult = await user.getIdTokenResult()
      const ms = Date.parse(tokenResult.authTime)
      if (Number.isFinite(ms)) return ms
    } catch {
      // Fall back to metadata if token inspection is unavailable.
    }
  }
  const lastSignIn = user.metadata?.lastSignInTime
  if (lastSignIn) {
    const ms = Date.parse(lastSignIn)
    if (Number.isFinite(ms)) return ms
  }
  return null
}

async function isLoginStaleForDeletion(user: User): Promise<boolean> {
  const authMs = await getLastAuthTimestampMs(user)
  if (authMs === null) return false
  return Date.now() - authMs >= RECENT_LOGIN_MAX_AGE_MS
}

function stripServerOnlyUserFields(data: DocumentData): DocumentData {
  // firestore.rules rejects client create of /users/{uid} if `studio` is present.
  const { studio: _studio, ...rest } = data
  return rest
}

function revenueCatApiKey(): string {
  const key = import.meta.env.VITE_REVENUECAT_API_KEY
  if (!key) {
    throw new Error('Google Play purchases are not active in this preview build.')
  }
  return key
}

function hasStudioEntitlement(customerInfo: CustomerInfo): boolean {
  const entitlements = Object.values(customerInfo.entitlements ?? {})
  return entitlements.some(
    (one) => one.identifier === STORE_ENTITLEMENT && one.isActive === true,
  )
}

function toBillingPurchase(productId: string, transactionId: string): BillingPurchase {
  return {
    productId,
    purchaseToken: transactionId,
    orderId: transactionId,
    acknowledged: true,
  }
}

function isUserCancelledPurchase(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e)
  return /cancel/i.test(message)
}

async function callWithWarmRetry<T>(request: () => Promise<{ data: T }>): Promise<T> {
  try {
    return (await request()).data
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (code !== 'functions/internal' && code !== 'functions/unavailable') throw e
    await new Promise((resolve) => setTimeout(resolve, 2500))
    return (await request()).data
  }
}

export const backend: BackendAdapter = {
  flavor: 'play',
  isFirebaseConfigured: isFirebaseConfigured && auth !== null && db !== null,
  tenantId: FIREBASE_TENANT_ID,
  databaseId: FIRESTORE_DATABASE_ID,
  feedbackUrl: 'mailto:support@maani-apps.firebaseapp.com?subject=Tile%20Planner%20Pro%20Feedback',

  subscribeAuthState(cb) {
    if (!auth) {
      cb(null)
      return () => {}
    }
    return onAuthStateChanged(auth, (u) => {
      cb(toUserSummary(u))
    })
  },

  async signInWithEmail(email, password) {
    const a = requireAuth()
    try {
      await signInWithEmailAndPassword(a, email, password)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not sign in.'), { cause: err })
    }
  },

  async signUpWithEmail(name, email, password) {
    const a = requireAuth()
    try {
      const cred = await createUserWithEmailAndPassword(a, email, password)
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() })
      }
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not create your account.'), { cause: err })
    }
  },

  async signInWithGoogle() {
    const a = requireAuth()
    try {
      if (isNativePlatform()) {
        const { idToken, rawNonce } = await signInWithGoogleNative()
        const credential = rawNonce
          ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
          : GoogleAuthProvider.credential(idToken)
        await signInWithCredential(a, credential)
        return
      }
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      await signInWithPopup(a, provider)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Google sign-in failed.'), { cause: err })
    }
  },

  async signOut() {
    if (!auth) return
    await fbSignOut(auth)
  },

  async sendPasswordReset(email) {
    const a = requireAuth()
    try {
      await sendPasswordResetEmail(a, email)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Could not send reset email.'), { cause: err })
    }
  },

  async reauthenticateWithPassword(password) {
    const a = requireAuth()
    const current = a.currentUser
    if (!current || !current.email) {
      throw new Error('No email account is currently signed in.')
    }
    try {
      const cred = EmailAuthProvider.credential(current.email, password)
      await reauthenticateWithCredential(current, cred)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Password verification failed.'), { cause: err })
    }
  },

  async reauthenticateWithGoogle() {
    const a = requireAuth()
    const current = a.currentUser
    if (!current) {
      throw new Error('No signed-in account to verify.')
    }
    try {
      if (isNativePlatform()) {
        const { idToken, rawNonce } = await signInWithGoogleNative()
        const credential = rawNonce
          ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
          : GoogleAuthProvider.credential(idToken)
        await reauthenticateWithCredential(current, credential)
        return
      }
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      await reauthenticateWithPopup(current, provider)
    } catch (err) {
      throw new Error(friendlyAuthError(err, 'Google verification failed.'), { cause: err })
    }
  },

  async deleteCurrentAccount() {
    const a = requireAuth()
    const firestore = requireDb()
    const current = a.currentUser
    if (!current) throw new Error('No signed-in account to delete.')

    // Pre-flight recent-login check before deleting Firestore data so stale
    // sessions prompt for re-authentication BEFORE any cloud documents are wiped.
    if (await isLoginStaleForDeletion(current)) {
      throw new RecentLoginRequiredError()
    }

    const uid = current.uid
    const projectsRef = collection(firestore, 'users', uid, 'projects')
    const userRef = doc(firestore, 'users', uid)

    const projectsSnap = await getDocs(projectsRef)
    const userSnap = await getDoc(userRef)
    const userBackup = userSnap.exists() ? stripServerOnlyUserFields(userSnap.data()) : null

    const deletedProjects: Array<{ ref: DocumentReference; data: DocumentData }> = []
    let deletedUserDoc = false

    try {
      for (const d of projectsSnap.docs) {
        const data = d.data()
        await deleteDoc(d.ref)
        deletedProjects.push({ ref: d.ref, data })
      }
      if (userSnap.exists()) {
        await deleteDoc(userRef)
        deletedUserDoc = true
      }

      await deleteUser(current)
    } catch (err) {
      await Promise.allSettled([
        ...deletedProjects.map(({ ref, data }) => setDoc(ref, data)),
        ...(deletedUserDoc && userBackup !== null ? [setDoc(userRef, userBackup)] : []),
      ])

      if (isRequiresRecentLoginError(err)) {
        throw new RecentLoginRequiredError()
      }
      throw new Error(friendlyAuthError(err, 'Could not delete the account.'), { cause: err })
    }
  },

  async fetchEntitlement() {
    if (!functions) return FREE_ENTITLEMENTS
    try {
      const fn = httpsCallable<Record<string, never>, unknown>(functions, 'tileGetEntitlement')
      const res = await fn({})
      return entitlementsFrom(res.data)
    } catch {
      return FREE_ENTITLEMENTS
    }
  },

  async connectStore() {
    if (!Capacitor.isNativePlatform()) return false
    if (storeConnected) return true
    try {
      await Purchases.configure({ apiKey: revenueCatApiKey() })
      if (import.meta.env.DEV) {
        await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG })
      }
      if (currentUid) {
        await Purchases.logIn({ appUserID: currentUid })
      }
      storeConnected = true
      return true
    } catch {
      return false
    }
  },

  async queryStudioProducts(productIds) {
    if (!Capacitor.isNativePlatform() || !storeConnected) return []
    try {
      const { products } = await Purchases.getProducts({
        productIdentifiers: productIds,
        type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
      })
      return products.map((product) => ({
        id: product.identifier,
        title: product.title,
        description: product.description,
        price: product.priceString,
        currency: product.currencyCode,
      }))
    } catch {
      return []
    }
  },

  async buyStudio(productId = STORE_PRODUCT_ID) {
    if (!Capacitor.isNativePlatform() || !storeConnected) {
      throw new Error('Google Play purchases are not available in this preview build.')
    }
    const { products } = await Purchases.getProducts({
      productIdentifiers: [productId],
      type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    })
    const product = products[0]
    if (!product) {
      throw new Error('That plan is not currently available on Google Play.')
    }
    let result
    try {
      result = await Purchases.purchaseStoreProduct({ product })
    } catch (e) {
      if (isUserCancelledPurchase(e)) {
        throw new Error('The purchase was cancelled.', { cause: e })
      }
      throw e
    }
    if (!hasStudioEntitlement(result.customerInfo)) {
      throw new Error('The purchase did not complete. Please try again.')
    }
    const purchase = toBillingPurchase(productId, result.transaction.transactionIdentifier)
    if (functions) {
      const verifyFn = httpsCallable<Record<string, unknown>, { ok: boolean; studio: boolean }>(
        functions,
        'tileVerifyPurchase',
      )
      await verifyFn({
        purchaseToken: purchase.purchaseToken,
        productId: purchase.productId,
        orderId: purchase.orderId,
      })
    }
    return purchase
  },

  async restoreStudio(productId = STORE_PRODUCT_ID) {
    if (!Capacitor.isNativePlatform() || !storeConnected) return false
    try {
      const { customerInfo } = await Purchases.restorePurchases()
      if (!hasStudioEntitlement(customerInfo)) return false
      const matched = customerInfo.nonSubscriptionTransactions.filter(
        (one) => one.productIdentifier === productId,
      )
      if (matched.length === 0) return false
      if (functions) {
        const verifyFn = httpsCallable<Record<string, unknown>, { ok: boolean; studio: boolean }>(
          functions,
          'tileVerifyPurchase',
        )
        await verifyFn({
          purchaseToken: matched[0].transactionIdentifier,
          productId: matched[0].productIdentifier,
          orderId: matched[0].transactionIdentifier,
        })
      }
      return true
    } catch {
      return false
    }
  },

  async setStoreAccount(uid) {
    currentUid = uid
    if (!Capacitor.isNativePlatform() || !storeConnected) return
    try {
      if (uid) {
        await Purchases.logIn({ appUserID: uid })
      } else {
        await Purchases.logOut()
      }
    } catch {
      // Non-fatal if store sync fails.
    }
  },

  async listCloudProjects(uid) {
    const firestore = requireDb()
    const q = query(
      collection(firestore, 'users', uid, 'projects'),
      orderBy('updatedAt', 'desc'),
      limit(200),
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => {
      const data = d.data() as Omit<SavedProject, 'id'>
      return { ...data, id: d.id }
    })
  },

  async saveCloudProject(uid, project) {
    const firestore = requireDb()
    const { id, ...rest } = project
    await setDoc(doc(collection(firestore, 'users', uid, 'projects'), id), rest, { merge: true })
  },

  async deleteCloudProject(uid, id) {
    const firestore = requireDb()
    await deleteDoc(doc(collection(firestore, 'users', uid, 'projects'), id))
  },

  async loadCloudPriceBook(uid) {
    const firestore = requireDb()
    const snap = await getDoc(doc(firestore, 'users', uid))
    if (!snap.exists()) return {}
    const data = snap.data() as { priceBook?: { prices?: PriceOverrides } }
    return data.priceBook?.prices ?? {}
  },

  async saveCloudPriceBook(uid, prices) {
    const firestore = requireDb()
    await setDoc(
      doc(firestore, 'users', uid),
      { priceBook: { prices, updatedAt: Date.now() } },
      { merge: true },
    )
  },

  async measureCloudRoom(input) {
    if (!functions) {
      throw new Error('Cloud room measurement is unavailable in offline mode.')
    }
    const fn = httpsCallable<
      { imageBase64: string; referenceMm: number; reference: string },
      RoomReading
    >(functions, 'tileMeasureRoomCall')
    return normaliseRoom(await callWithWarmRetry(() => fn(input)))
  },

  async identifyCloudTile(input) {
    if (!functions) {
      throw new Error('Cloud tile identification is unavailable in offline mode.')
    }
    const fn = httpsCallable<
      { imageBase64: string; referenceMm: number; reference: string; nominalInches?: string },
      TileReading
    >(functions, 'tileIdentifyTileCall')
    return normaliseTile(await callWithWarmRetry(() => fn(input)))
  },

  async designCloudStudio(input) {
    if (!functions) {
      throw new Error('Cloud Design Studio is unavailable in offline mode.')
    }
    const fn = httpsCallable<
      {
        imageBase64?: string
        brief: string
        roomLengthMm: number
        roomWidthMm: number
        catalogue: { id: string; name: string; size: string; design: string }[]
      },
      DesignAnswer
    >(functions, 'tileDesignStudioCall')
    const answer = await callWithWarmRetry(() => fn(input))
    return normaliseDesign(answer, tileIds(), patternIds())
  },

  async renderCloudRoom(input) {
    if (!functions) {
      throw new Error('Cloud room render is unavailable in offline mode.')
    }
    const fn = httpsCallable<
      {
        roomImageBase64: string
        floorImageBase64?: string
        tileDescription: string
        pattern: string
        groutColor: string
        groutWidthMm: number
      },
      RenderResult
    >(functions, 'tileRenderRoomCall')
    const answer = await callWithWarmRetry(() => fn(input))
    return answer ?? null
  },

  async askCloudAdvisor({ question, history, context }) {
    if (!functions) {
      throw new Error('Cloud AI advisor is unavailable in offline mode.')
    }
    const fn = httpsCallable<
      {
        question: string
        history: { role: 'user' | 'assistant'; text: string }[]
        context: unknown
        tileIds: string[]
      },
      AdvisorAnswer
    >(functions, 'tileAskAdvisorCall')
    return callWithWarmRetry(() =>
      fn({
        question,
        history: capHistory(history) as AdvisorMessage[],
        context,
        tileIds: tileIds(),
      }),
    )
  },
}
