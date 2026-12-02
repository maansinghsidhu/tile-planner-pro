import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { backend } from '@backend'
import type { AppFlavor, AuthUserSummary } from '@/backend/types'
import {
  FREE_ENTITLEMENTS,
  applyTierPreview,
  readStoredTierPreview,
  writeStoredTierPreview,
  type Entitlements,
  type TierPreview,
} from '@/lib/entitlements'

export interface AuthContextValue {
  user: AuthUserSummary | null
  loading: boolean
  flavor: AppFlavor
  isFirebaseConfigured: boolean
  feedbackUrl: string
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
  reauthenticateWithPassword: (password: string) => Promise<void>
  reauthenticateWithGoogle: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(
    backend.flavor === 'play' && backend.isFirebaseConfigured,
  )
  const [serverEntitlement, setServerEntitlement] = useState<Entitlements>(() =>
    backend.flavor === 'foss'
      ? { ...FREE_ENTITLEMENTS, cloudAI: false, render: false, studio: false, syncAllowed: false }
      : FREE_ENTITLEMENTS,
  )
  const [tierPreview, setTierPreviewState] = useState<TierPreview>(() =>
    backend.flavor === 'foss' ? 'live' : readStoredTierPreview(),
  )

  const setTierPreview = useCallback((preview: TierPreview) => {
    if (backend.flavor === 'foss') return
    writeStoredTierPreview(preview)
    setTierPreviewState(preview)
  }, [])

  const refreshEntitlement = useCallback(async () => {
    setServerEntitlement(await backend.fetchEntitlement())
  }, [])

  useEffect(() => {
    const unsub = backend.subscribeAuthState((u) => {
      setUser(u)
      setLoading(false)
      void backend.setStoreAccount(u?.uid ?? null)
      void backend.fetchEntitlement().then(setServerEntitlement)
    })

    // Core calculator never needs an account, so a slow or stuck auth listener
    // must not block the UI.
    const giveUp = window.setTimeout(() => setLoading(false), 3000)
    return () => {
      unsub()
      window.clearTimeout(giveUp)
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await backend.signInWithEmail(email, password)
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    await backend.signUpWithEmail(name, email, password)
    const trimmed = name.trim()
    if (trimmed) {
      setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev))
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    await backend.signInWithGoogle()
  }, [])

  const signOut = useCallback(async () => {
    await backend.signOut()
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await backend.sendPasswordReset(email)
  }, [])

  const reauthenticateWithPassword = useCallback(async (password: string) => {
    await backend.reauthenticateWithPassword(password)
  }, [])

  const reauthenticateWithGoogle = useCallback(async () => {
    await backend.reauthenticateWithGoogle()
  }, [])

  const deleteAccount = useCallback(async () => {
    await backend.deleteCurrentAccount()
  }, [])

  const entitlement = useMemo(
    () =>
      backend.flavor === 'foss'
        ? serverEntitlement
        : applyTierPreview(serverEntitlement, tierPreview),
    [serverEntitlement, tierPreview],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      flavor: backend.flavor,
      isFirebaseConfigured: backend.isFirebaseConfigured,
      feedbackUrl: backend.feedbackUrl,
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
      reauthenticateWithPassword,
      reauthenticateWithGoogle,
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
      reauthenticateWithPassword,
      reauthenticateWithGoogle,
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
