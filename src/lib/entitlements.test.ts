import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FREE_ENTITLEMENTS,
  TIER_PREVIEW_STORAGE_KEY,
  applyTierPreview,
  entitlementsFrom,
  readStoredTierPreview,
  writeStoredTierPreview,
} from './entitlements'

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
    expect(entitlement.render).toBe(true)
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

describe('local tier preview', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to live server entitlements', () => {
    expect(readStoredTierPreview()).toBe('live')
    expect(applyTierPreview(FREE_ENTITLEMENTS, 'live')).toBe(FREE_ENTITLEMENTS)
  })

  it('locks AI, render, sync, and limits to 3 projects in free preview', () => {
    const free = applyTierPreview(FREE_ENTITLEMENTS, 'free')
    expect(free).toEqual({
      mode: 'subscribers',
      cloudAI: false,
      render: false,
      studio: false,
      projectLimit: 3,
      syncAllowed: false,
    })
  })

  it('unlocks Studio, render, sync, and 100 projects in pro preview', () => {
    const lockedServer = applyTierPreview(FREE_ENTITLEMENTS, 'free')
    const pro = applyTierPreview(lockedServer, 'pro')
    expect(pro).toEqual({
      mode: 'subscribers',
      cloudAI: true,
      render: true,
      studio: true,
      projectLimit: 100,
      syncAllowed: true,
    })
  })

  it('persists and restores preview selection', () => {
    writeStoredTierPreview('free')
    expect(store.get(TIER_PREVIEW_STORAGE_KEY)).toBe('free')
    expect(readStoredTierPreview()).toBe('free')
    writeStoredTierPreview('live')
    expect(readStoredTierPreview()).toBe('live')
  })
})
