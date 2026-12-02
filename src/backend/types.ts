import type { Area, MaterialSettings, ProjectResult, TileSpec, UnitSystem } from '@/engine'
import type { TileProjectState } from '@/data/presets'
import type {
  AdvisorAnswer,
  DesignAnswer,
  RenderResult,
  RoomReading,
  TileReading,
} from '@/lib/ai/types'
import type { BillingProduct, BillingPurchase } from '@/lib/billing/types'
import type { Entitlements } from '@/lib/entitlements'

export type AppFlavor = 'play' | 'foss'

export interface ProjectSummary {
  tiles: number
  boxes: number
  areaSqm: number
  costLow: number | null
  costHigh: number | null
  pattern: string
}

export interface SavedProject {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  input: TileProjectState
  summary: ProjectSummary
}

export interface PriceOverride {
  low: number
  high: number
  updatedAt: number
}

export type PriceOverrides = Record<string, PriceOverride>

export interface AuthUserSummary {
  uid: string
  email: string
  displayName: string
  providerIds: string[]
  lastSignInTime?: string
}

export class RecentLoginRequiredError extends Error {
  constructor(
    message = 'For your security, verify your sign-in before permanently deleting your account.',
  ) {
    super(message)
    this.name = 'RecentLoginRequiredError'
  }
}

export interface BackendAdapter {
  readonly flavor: AppFlavor
  readonly isFirebaseConfigured: boolean
  readonly tenantId: string
  readonly databaseId: string
  readonly feedbackUrl: string

  subscribeAuthState(cb: (user: AuthUserSummary | null) => void): () => void
  signInWithEmail(email: string, password: string): Promise<void>
  signUpWithEmail(name: string, email: string, password: string): Promise<void>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  reauthenticateWithPassword(password: string): Promise<void>
  reauthenticateWithGoogle(): Promise<void>
  deleteCurrentAccount(): Promise<void>

  fetchEntitlement(): Promise<Entitlements>
  connectStore(): Promise<boolean>
  queryStudioProducts(productIds: string[]): Promise<BillingProduct[]>
  buyStudio(productId?: string): Promise<BillingPurchase>
  restoreStudio(productId?: string): Promise<boolean>
  setStoreAccount(uid: string | null): Promise<void>

  listCloudProjects(uid: string): Promise<SavedProject[]>
  saveCloudProject(uid: string, project: SavedProject): Promise<void>
  deleteCloudProject(uid: string, id: string): Promise<void>
  loadCloudPriceBook(uid: string): Promise<PriceOverrides>
  saveCloudPriceBook(uid: string, prices: PriceOverrides): Promise<void>

  measureCloudRoom(input: {
    imageBase64: string
    referenceMm: number
    reference: string
  }): Promise<RoomReading>
  identifyCloudTile(input: {
    imageBase64: string
    referenceMm: number
    reference: string
    nominalInches?: string
  }): Promise<TileReading>
  designCloudStudio(input: {
    imageBase64?: string
    brief: string
    roomLengthMm: number
    roomWidthMm: number
    catalogue: { id: string; name: string; size: string; design: string }[]
  }): Promise<DesignAnswer>
  renderCloudRoom(input: {
    roomImageBase64: string
    floorImageBase64?: string
    tileDescription: string
    pattern: string
    groutColor: string
    groutWidthMm: number
  }): Promise<RenderResult | null>
  askCloudAdvisor(payload: {
    question: string
    history: { role: 'user' | 'assistant'; text: string }[]
    context: unknown
  }): Promise<AdvisorAnswer>
}

export type { Area, MaterialSettings, ProjectResult, TileSpec, UnitSystem }
