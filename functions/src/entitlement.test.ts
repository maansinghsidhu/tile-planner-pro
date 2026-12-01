import { beforeEach, describe, expect, it, vi } from 'vitest'

let mockTierDoc: { mode?: string } | undefined
let mockUserDoc: { studio?: boolean } | undefined

vi.mock('./admin', () => ({
  adminDb: {
    collection: (name: string) => ({
      doc: () => ({
        get: async () => ({
          data: () => (name === 'config' ? mockTierDoc : mockUserDoc),
        }),
        set: async () => {},
      }),
    }),
  },
  tenantAuth: {
    getUser: async () => ({ customClaims: {} }),
  },
}))

import { entitlementFor, forgetMode } from './entitlement'

describe('entitlementFor', () => {
  beforeEach(() => {
    forgetMode()
    mockTierDoc = undefined
    mockUserDoc = undefined
  })

  it('includes render: true in all-free mode', async () => {
    mockTierDoc = { mode: 'all-free' }
    const ent = await entitlementFor(undefined)
    expect(ent).toEqual({
      mode: 'all-free',
      studio: true,
      projectLimit: 100,
      syncAllowed: true,
      cloudAI: true,
      render: true,
    })
  })

  it('grants render, cloudAI, syncAllowed, and 100 projects to studio subscribers', async () => {
    mockTierDoc = { mode: 'subscribers' }
    mockUserDoc = { studio: true }
    const ent = await entitlementFor('user-1')
    expect(ent).toEqual({
      mode: 'subscribers',
      studio: true,
      projectLimit: 100,
      syncAllowed: true,
      cloudAI: true,
      render: true,
    })
  })

  it('locks render, cloudAI, and syncAllowed for non-subscribers in subscribers mode', async () => {
    mockTierDoc = { mode: 'subscribers' }
    mockUserDoc = { studio: false }
    const ent = await entitlementFor('user-2')
    expect(ent).toEqual({
      mode: 'subscribers',
      studio: false,
      projectLimit: 3,
      syncAllowed: false,
      cloudAI: false,
      render: false,
    })
  })
})
