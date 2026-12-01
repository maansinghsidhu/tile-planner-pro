import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore'
import { auth, db } from '@/firebase'
import { fetchEntitlement } from '@/lib/cloud'
import { setStoreAccount } from '@/lib/billing/store'
import {
  FREE_ENTITLEMENTS,
  applyTierPreview,
  readStoredTierPreview,
  writeStoredTierPreview,
  type Entitlements,
  type TierPreview,
} from '@/lib/entitlements'
import { isNativePlatform, signInWithGoogleNative } from './googleNative'

export interface AuthContextValue {
  user: User | null
  loading: boolean
  displayName: string
  email: string
  /** What this account may do (including any local QA tier preview). */
  entitlement: Entitlements
  /** Unmodified entitlement returned by the server. */
  serverEntitlement: Entitlements
  tierPreview: TierPreview
  setTierPreview: (preview: TierPreview) => void
  /** Ask the server again what this account may do. */
  refreshEntitlement: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [serverEntitlement, setServerEntitlement] = useState<Entitlements>(FREE_ENTITLEMENTS)
  const [tierPreview, setTierPreviewState] = useState<TierPreview>(() => readStoredTierPreview())

  const setTierPreview = useCallback((preview: TierPreview) => {
    writeStoredTierPreview(preview)
    setTierPreviewState(preview)
  }, [])

  const refreshEntitlement = useCallback(async () => {
    setServerEntitlement(await fetchEntitlement())
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
      // Bind RevenueCat's app user ID to the Firebase account so purchases follow it.
      void setStoreAccount(u?.uid ?? null)
      // What the account may do follows the account.
      void fetchEntitlement().then(setServerEntitlement)
    })
    // The calculator never needs an account, so a slow or stuck auth listener
    // must not hold the interface hostage. Give up waiting after a short
    // while and let the sign-in form render.
    const giveUp = window.setTimeout(() => setLoading(false), 3000)
    return () => {
      unsub()
      window.clearTimeout(giveUp)
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (isNativePlatform()) {
      const { idToken, rawNonce } = await signInWithGoogleNative()
      const credential = rawNonce
        ? new OAuthProvider('google.com').credential({ idToken, rawNonce })
        : GoogleAuthProvider.credential(idToken)
      await signInWithCredential(auth, credential)
      return
    }
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    await signInWithPopup(auth, provider)
  }, [])

  const signOut = useCallback(async () => {
    await fbSignOut(auth)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }, [])

  const deleteAccount = useCallback(async () => {
    const current = auth.currentUser
    if (!current) throw new Error('No signed-in account to delete.')

    const uid = current.uid
    const projectsSnap = await getDocs(collection(db, 'users', uid, 'projects'))
    for (const d of projectsSnap.docs) {
      await deleteDoc(d.ref)
    }
    await deleteDoc(doc(db, 'users', uid)).catch(() => {})

    try {
      await deleteUser(current)
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message.includes('auth/requires-recent-login')) {
        throw new Error('For security, sign out and sign back in before deleting your account.', {
          cause: err,
        })
      }
      throw err
    }
  }, [])

  const entitlement = useMemo(
    () => applyTierPreview(serverEntitlement, tierPreview),
    [serverEntitlement, tierPreview],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      displayName: user?.displayName ?? '',
      email: user?.email ?? '',
      entitlement,
      serverEntitlement,
      tierPreview,
      setTierPreview,
      refreshEntitlement,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      deleteAccount,
    }),
    [
      user,
      loading,
      entitlement,
      serverEntitlement,
      tierPreview,
      setTierPreview,
      refreshEntitlement,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      deleteAccount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
