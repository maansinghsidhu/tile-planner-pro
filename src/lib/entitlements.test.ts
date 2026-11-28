import { describe, expect, it } from 'vitest'
import { entitlementsFrom, FREE_ENTITLEMENTS } from './entitlements'

describe('reading what the server said', () => {
  it('takes a good answer as it is', () => {
    const entitlement = entitlementsFrom({
      mode: 'subscribers',
      cloudAI: true,
      render: true,
      studio: true,
      projectLimit: 3,
      syncAllowed: true,
    })
    expect(entitlement.mode).toBe('subscribers')
    expect(entitlement.cloudAI).toBe(true)
    expect(entitlement.projectLimit).toBe(3)
    expect(entitlement.syncAllowed).toBe(true)
  })

  it('fails open', () => {
    const entitlement = entitlementsFrom(undefined)
    expect(entitlement.mode).toBe('all-free')
    expect(entitlement.cloudAI).toBe(false)
    expect(entitlement.projectLimit).toBeGreaterThan(0)
  })

  it('does not believe a mode it does not know', () => {
    expect(entitlementsFrom({ mode: 'platinum' }).mode).toBe('all-free')
  })

  it('does not believe a limit that is not a number', () => {
    expect(entitlementsFrom({ projectLimit: 'lots' }).projectLimit).toBe(100)
    expect(entitlementsFrom({ projectLimit: 0 }).projectLimit).toBe(100)
    expect(entitlementsFrom({ projectLimit: -3 }).projectLimit).toBe(100)
    expect(entitlementsFrom({ projectLimit: 7.8 }).projectLimit).toBe(7)
  })

  it('does not believe a flag that is not one', () => {
    const entitlement = entitlementsFrom({ cloudAI: 'yes', studio: 1 })
    expect(entitlement.cloudAI).toBe(false)
    expect(entitlement.studio).toBe(false)
  })
})

describe('the free answer', () => {
  it('opens the calculator and the drawing', () => {
    expect(FREE_ENTITLEMENTS.cloudAI).toBe(true)
    expect(FREE_ENTITLEMENTS.render).toBe(true)
    expect(FREE_ENTITLEMENTS.projectLimit).toBeGreaterThan(0)
  })
})
