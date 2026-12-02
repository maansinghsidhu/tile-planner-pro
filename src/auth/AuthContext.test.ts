// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type DocData = Record<string, unknown>

const store = new Map<string, DocData>()

const mockAuthState: {
  currentUser: {
    uid: string
    email?: string
    displayName?: string
    providerData?: Array<{ providerId: string }>
    metadata?: { lastSignInTime?: string }
    getIdTokenResult?: () => Promise<{ authTime: string }>
  } | null
} = {
  currentUser: null,
}

const deleteUserMock = vi.fn()
const deleteDocSpy = vi.fn()
const signOutMock = vi.fn().mockResolvedValue(undefined)
const reauthCredentialMock = vi.fn().mockResolvedValue(undefined)
const reauthPopupMock = vi.fn().mockResolvedValue(undefined)
const httpsCallableMock = vi.fn((..._args: unknown[]) =>
  vi.fn().mockResolvedValue({ data: { mode: 'all-free', cloudAI: true, render: true, studio: true, projectLimit: 100, syncAllowed: true } }),
)

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
  registerPlugin: vi.fn(() => ({})),
}))

vi.mock('@revenuecat/purchases-capacitor', () => ({
  Purchases: {
    configure: vi.fn(),
    setLogLevel: vi.fn(),
    logIn: vi.fn(),
    logOut: vi.fn(),
    getProducts: vi.fn(async () => ({ products: [] })),
    purchaseStoreProduct: vi.fn(),
    restorePurchases: vi.fn(),
  },
  LOG_LEVEL: { DEBUG: 'DEBUG' },
  PRODUCT_CATEGORY: { NON_SUBSCRIPTION: 'NON_SUBSCRIPTION' },
}))

vi.mock('@/play/firebase', () => ({
  FIREBASE_PROJECT_ID: 'maani-apps',
  FIREBASE_TENANT_ID: 'tile-planner-r1hsz',
  FIRESTORE_DATABASE_ID: 'tile',
  isFirebaseConfigured: true,
  app: {},
  auth: mockAuthState,
  db: {},
  functions: {},
}))

vi.mock('@/play/googleNative', () => ({
  isNativePlatform: () => false,
  signInWithGoogleNative: vi.fn(),
}))

vi.mock('firebase/functions', () => ({
  httpsCallable: httpsCallableMock,
}))

vi.mock('firebase/auth', () => ({
  EmailAuthProvider: {
    credential: vi.fn((email: string, password: string) => ({
      providerId: 'password',
      email,
      password,
    })),
  },
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn()
    static credential = vi.fn()
  },
  OAuthProvider: class {
    credential = vi.fn()
  },
  createUserWithEmailAndPassword: vi.fn(),
  deleteUser: (...args: unknown[]) => deleteUserMock(...args),
  onAuthStateChanged: (_auth: unknown, cb: (u: unknown) => void) => {
    cb(mockAuthState.currentUser)
    return () => {}
  },
  reauthenticateWithCredential: (...args: unknown[]) => reauthCredentialMock(...args),
  reauthenticateWithPopup: (...args: unknown[]) => reauthPopupMock(...args),
  sendPasswordResetEmail: vi.fn(),
  signInWithCredential: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: (...args: unknown[]) => signOutMock(...args),
  updateProfile: vi.fn(),
}))

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...segments: string[]) => ({
    kind: 'collection',
    path: segments.join('/'),
  }),
  doc: (_db: unknown, ...segments: string[]) => ({
    kind: 'doc',
    path: segments.join('/'),
    id: segments[segments.length - 1],
  }),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn((colRef: unknown) => colRef),
  getDocs: async (colRef: { path: string }) => {
    const prefix = `${colRef.path}/`
    const docs = [...store.entries()]
      .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
      .map(([path, data]) => ({
        id: path.slice(prefix.length),
        ref: { kind: 'doc', path, id: path.slice(prefix.length) },
        data: () => structuredClone(data),
      }))
    return { docs }
  },
  getDoc: async (docRef: { path: string }) => {
    const data = store.get(docRef.path)
    return {
      exists: () => data !== undefined,
      data: () => (data !== undefined ? structuredClone(data) : undefined),
    }
  },
  deleteDoc: async (docRef: { path: string }) => {
    deleteDocSpy(docRef.path)
    store.delete(docRef.path)
  },
  setDoc: async (docRef: { path: string }, data: DocData) => {
    const isTopLevelUserDoc = /^users\/[^/]+$/.test(docRef.path)
    const isCreate = !store.has(docRef.path)
    if (isTopLevelUserDoc && isCreate && 'studio' in data) {
      throw Object.assign(new Error('Missing or insufficient permissions.'), {
        code: 'permission-denied',
      })
    }
    store.set(docRef.path, structuredClone(data))
  },
}))

const { AuthProvider, useAuth } = await import('@/auth/AuthContext')
const { RecentLoginRequiredError } = await import('@/backend/types')
const { backend: playBackend } = await import('@/play/backend')
const { backend: fossBackend } = await import('@/foss/backend')
type AuthContextValue = import('@/auth/AuthContext').AuthContextValue

describe('AuthContext & Play/FOSS isolation', () => {
  let container: HTMLDivElement
  let root: Root
  let authCtx: AuthContextValue

  function Harness() {
    authCtx = useAuth()
    return null
  }

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    localStorage.clear()
    store.clear()
    deleteUserMock.mockReset()
    deleteDocSpy.mockReset()
    signOutMock.mockClear()
    reauthCredentialMock.mockClear()
    reauthPopupMock.mockClear()
    mockAuthState.currentUser = null

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  function mountProvider() {
    act(() => {
      root.render(createElement(AuthProvider, null, createElement(Harness)))
    })
  }

  it('pins the isolated Firebase tenant and named Firestore database on play backend', () => {
    expect(playBackend.flavor).toBe('play')
    expect(playBackend.tenantId).toBe('tile-planner-r1hsz')
    expect(playBackend.databaseId).toBe('tile')
    expect(fossBackend.flavor).toBe('foss')
    expect(fossBackend.isFirebaseConfigured).toBe(false)
    expect(fossBackend.tenantId).toBe('')
    expect(fossBackend.databaseId).toBe('')
  })

  it('restores all cloud projects and profile data when deleteUser rejects with auth/requires-recent-login', async () => {
    const uid = 'user-1'
    mockAuthState.currentUser = {
      uid,
      email: 'ada@example.com',
      providerData: [{ providerId: 'password' }],
      metadata: { lastSignInTime: new Date().toUTCString() },
    }
    store.set(`users/${uid}`, {
      email: 'ada@example.com',
      displayName: 'Ada',
      studio: true,
      priceBook: { prices: { 'tile.porcelain': { low: 4, high: 9, updatedAt: 100 } } },
    })
    store.set(`users/${uid}/projects/p1`, { name: 'Master Bath', updatedAt: 10 })
    store.set(`users/${uid}/projects/p2`, { name: 'Kitchen Floor', updatedAt: 20 })

    deleteUserMock.mockRejectedValue(
      Object.assign(new Error('Firebase: Error (auth/requires-recent-login).'), {
        code: 'auth/requires-recent-login',
      }),
    )

    mountProvider()

    await expect(authCtx.deleteAccount()).rejects.toBeInstanceOf(RecentLoginRequiredError)

    expect(store.get(`users/${uid}/projects/p1`)).toEqual({ name: 'Master Bath', updatedAt: 10 })
    expect(store.get(`users/${uid}/projects/p2`)).toEqual({ name: 'Kitchen Floor', updatedAt: 20 })
    expect(store.get(`users/${uid}`)).toEqual({
      email: 'ada@example.com',
      displayName: 'Ada',
      priceBook: { prices: { 'tile.porcelain': { low: 4, high: 9, updatedAt: 100 } } },
    })
  })

  it('aborts before touching Firestore when sign-in is already older than the recent-login window', async () => {
    const uid = 'user-stale'
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toUTCString()
    mockAuthState.currentUser = {
      uid,
      email: 'stale@example.com',
      providerData: [{ providerId: 'password' }],
      metadata: { lastSignInTime: tenMinutesAgo },
      getIdTokenResult: async () => ({ authTime: tenMinutesAgo }),
    }
    store.set(`users/${uid}`, { email: 'stale@example.com', studio: true })
    store.set(`users/${uid}/projects/p1`, { name: 'Shower Floor', updatedAt: 5 })

    mountProvider()

    await expect(authCtx.deleteAccount()).rejects.toBeInstanceOf(RecentLoginRequiredError)

    expect(deleteDocSpy).not.toHaveBeenCalled()
    expect(deleteUserMock).not.toHaveBeenCalled()
    expect(store.get(`users/${uid}`)).toEqual({ email: 'stale@example.com', studio: true })
    expect(store.get(`users/${uid}/projects/p1`)).toEqual({ name: 'Shower Floor', updatedAt: 5 })
  })

  it('re-authenticates with password and then deletes cloud projects, user doc, and auth user', async () => {
    const uid = 'user-fresh'
    const justNow = new Date().toUTCString()
    mockAuthState.currentUser = {
      uid,
      email: 'fresh@example.com',
      providerData: [{ providerId: 'password' }],
      metadata: { lastSignInTime: justNow },
      getIdTokenResult: async () => ({ authTime: justNow }),
    }
    store.set(`users/${uid}`, { email: 'fresh@example.com' })
    store.set(`users/${uid}/projects/p1`, { name: 'Entryway', updatedAt: 1 })
    deleteUserMock.mockResolvedValue(undefined)

    mountProvider()

    await authCtx.reauthenticateWithPassword('secret123')
    expect(reauthCredentialMock).toHaveBeenCalledTimes(1)

    await authCtx.deleteAccount()

    expect(deleteUserMock).toHaveBeenCalledWith(mockAuthState.currentUser)
    expect(store.has(`users/${uid}`)).toBe(false)
    expect(store.has(`users/${uid}/projects/p1`)).toBe(false)

    await authCtx.signOut()
    expect(signOutMock).toHaveBeenCalledTimes(1)
  })

  it('switches tierPreview between live, free, and pro cleanly', () => {
    mountProvider()

    expect(authCtx.tierPreview).toBe('live')
    act(() => {
      authCtx.setTierPreview('free')
    })
    expect(authCtx.tierPreview).toBe('free')
    expect(authCtx.entitlement.projectLimit).toBe(3)
    expect(authCtx.entitlement.cloudAI).toBe(false)

    act(() => {
      authCtx.setTierPreview('pro')
    })
    expect(authCtx.tierPreview).toBe('pro')
    expect(authCtx.entitlement.projectLimit).toBe(100)
    expect(authCtx.entitlement.cloudAI).toBe(true)
  })
})
