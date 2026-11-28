import { describe, expect, it } from 'vitest'
import { isMode, LIMITS, limitsFor, readMode } from './tier'

describe('the modes', () => {
  it('knows which are real', () => {
    expect(isMode('all-free')).toBe(true)
    expect(isMode('subscribers')).toBe(true)
    expect(isMode('staff-only')).toBe(true)
    expect(isMode('nonsense')).toBe(false)
    expect(isMode(undefined)).toBe(false)
  })

  it('fails open', () => {
    // A mistyped configuration must not lock everybody out of an app that
    // worked a minute ago.
    expect(readMode('nonsense')).toBe('all-free')
    expect(readMode(undefined)).toBe('all-free')
    expect(readMode(null)).toBe('all-free')
    expect(readMode(42)).toBe('all-free')
    expect(readMode('subscribers')).toBe('subscribers')
  })
})

describe('what each mode opens', () => {
  it('opens everything in the free mode', () => {
    const limits = limitsFor('all-free')
    expect(limits.cloudAI).toBe(true)
    expect(limits.syncAllowed).toBe(true)
    expect(limits.projectLimit).toBeGreaterThan(3)
  })

  it('closes the AI, the sync and the extra projects for subscribers', () => {
    const limits = limitsFor('subscribers')
    expect(limits.cloudAI).toBe(false)
    expect(limits.syncAllowed).toBe(false)
    expect(limits.projectLimit).toBe(3)
  })

  it('closes the AI for staff only, and leaves the rest alone', () => {
    const limits = limitsFor('staff-only')
    expect(limits.cloudAI).toBe(false)
    expect(limits.syncAllowed).toBe(true)
    expect(limits.projectLimit).toBeGreaterThan(3)
  })

  it('has a limit for every mode', () => {
    for (const mode of Object.keys(LIMITS)) {
      expect(limitsFor(mode as never).projectLimit).toBeGreaterThan(0)
    }
  })
})
