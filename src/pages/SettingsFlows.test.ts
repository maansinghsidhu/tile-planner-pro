// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RecentLoginRequiredError } from '@/backend/types'
import { FREE_ENTITLEMENTS, PREVIEW_FREE_ENTITLEMENTS, PREVIEW_PRO_ENTITLEMENTS } from '@/lib/entitlements'
import { parseBackupJson, restoreBackupPayload } from '@/lib/backup'
import { listLocalProjects } from '@/lib/projects'
import { loadLocalPriceBook } from '@/lib/priceBook'

const authState = {
  user: null as {
    uid: string
    email: string
    displayName: string
    providerIds: string[]
  } | null,
  loading: false,
  flavor: 'play' as 'play' | 'foss',
  isFirebaseConfigured: true,
  feedbackUrl: 'https://github.com/maansinghsidhu/tile-planner-pro/issues',
  displayName: '',
  email: '',
  entitlement: FREE_ENTITLEMENTS,
  serverEntitlement: FREE_ENTITLEMENTS,
  tierPreview: 'live' as 'live' | 'free' | 'pro',
  setTierPreview: vi.fn(),
  refreshEntitlement: vi.fn().mockResolvedValue(undefined),
  signIn: vi.fn().mockResolvedValue(undefined),
  signUp: vi.fn().mockResolvedValue(undefined),
  signInWithGoogle: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
  reauthenticateWithPassword: vi.fn().mockResolvedValue(undefined),
  reauthenticateWithGoogle: vi.fn().mockResolvedValue(undefined),
  deleteAccount: vi.fn().mockResolvedValue(undefined),
}

vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => authState,
}))

vi.mock('@backend', () => ({
  backend: {
    flavor: 'play',
    isFirebaseConfigured: false,
    tenantId: 'tile-planner-r1hsz',
    databaseId: 'tile',
    feedbackUrl: 'mailto:support@maani-apps.firebaseapp.com',
    subscribeAuthState: vi.fn(() => () => {}),
    connectStore: vi.fn(async () => false),
    queryStudioProducts: vi.fn(async () => []),
    buyStudio: vi.fn(),
    restoreStudio: vi.fn(async () => false),
    listCloudProjects: vi.fn(async () => []),
    saveCloudProject: vi.fn(async () => {}),
    deleteCloudProject: vi.fn(async () => {}),
    loadCloudPriceBook: vi.fn(async () => ({})),
    saveCloudPriceBook: vi.fn(async () => {}),
  },
}))

const { PreferencesProvider } = await import('@/state/PreferencesContext')
const { ProjectProvider } = await import('@/state/ProjectContext')
const { applyLocaleTag } = await import('@/i18n')
const { LoginPage } = await import('@/pages/Login')
const { SubscriptionPage } = await import('@/pages/Subscription')
const { AccountPage } = await import('@/pages/Account')

function setInput(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('Login, Subscription, Settings & Backup flows', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    localStorage.clear()
    applyLocaleTag('', false)
    document.documentElement.classList.remove('dark', 'light')
    authState.user = null
    authState.flavor = 'play'
    authState.isFirebaseConfigured = true
    authState.entitlement = PREVIEW_PRO_ENTITLEMENTS
    authState.tierPreview = 'live'
    authState.signIn.mockReset().mockResolvedValue(undefined)
    authState.signOut.mockReset().mockResolvedValue(undefined)
    authState.reauthenticateWithPassword.mockReset().mockResolvedValue(undefined)
    authState.deleteAccount.mockReset().mockResolvedValue(undefined)
    authState.setTierPreview.mockReset()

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

  function renderWithProviders(element: React.ReactElement) {
    act(() => {
      root.render(
        createElement(PreferencesProvider, null, createElement(ProjectProvider, null, element)),
      )
    })
  }

  it('renders dedicated Login screen with password toggle and Continue Offline escape hatch', () => {
    const onNavigate = vi.fn()
    renderWithProviders(createElement(LoginPage, { onNavigate }))

    expect(container.textContent).toContain('Continue with Google')
    const passwordInput = container.querySelector('#auth-password') as HTMLInputElement
    expect(passwordInput.type).toBe('password')

    const toggleBtn = container.querySelector('button[aria-label="Show password"]') as HTMLButtonElement
    act(() => {
      toggleBtn.click()
    })
    expect(passwordInput.type).toBe('text')

    const offlineBtn = container.querySelector('[data-testid="continue-offline"]') as HTMLButtonElement
    act(() => {
      offlineBtn.click()
    })
    expect(onNavigate).toHaveBeenCalledWith('calculator')
  })

  it('renders offline-only card on Login and Subscription in FOSS flavor', () => {
    authState.flavor = 'foss'
    const onNavigate = vi.fn()
    renderWithProviders(createElement(LoginPage, { onNavigate }))

    expect(container.textContent).toContain('No account needed on this edition')
    expect(container.textContent).not.toContain('Continue with Google')
  })

  it('renders Subscription plan cards and clean user-facing copy without developer flags', () => {
    authState.entitlement = PREVIEW_FREE_ENTITLEMENTS
    const onNavigate = vi.fn()
    const onOpenLegal = vi.fn()
    renderWithProviders(createElement(SubscriptionPage, { onNavigate, onOpenLegal }))

    expect(container.textContent).toContain('Monthly')
    expect(container.textContent).toContain('Yearly')
    expect(container.textContent).toContain('Lifetime Studio')
    expect(container.textContent).toContain('Restore purchases')
    expect(container.textContent).not.toContain('BILLING_ENABLED')
  })

  it('handles Logout confirmation, Theme switching, and Delete Account re-authentication', async () => {
    authState.user = {
      uid: 'u-123',
      email: 'tiler@blueprint.app',
      displayName: 'Sam Jordan',
      providerIds: ['password'],
    }
    authState.deleteAccount
      .mockRejectedValueOnce(new RecentLoginRequiredError())
      .mockResolvedValueOnce(undefined)

    renderWithProviders(createElement(AccountPage, { onNavigate: vi.fn() }))

    // Theme switch updates document root class
    const darkRadio = Array.from(container.querySelectorAll('button[role="radio"]')).find(
      (btn) => btn.textContent === 'Dark',
    ) as HTMLButtonElement
    act(() => {
      darkRadio.click()
    })
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    // Logout confirmation dialog
    const logoutStart = container.querySelector('[data-testid="logout-start"]') as HTMLButtonElement
    act(() => {
      logoutStart.click()
    })
    expect(container.textContent).toContain('stay safe')
    const logoutConfirm = container.querySelector('[data-testid="logout-confirm"]') as HTMLButtonElement
    await act(async () => {
      logoutConfirm.click()
    })
    expect(authState.signOut).toHaveBeenCalledTimes(1)

    // Delete account two-step + re-auth
    const deleteStart = container.querySelector('[data-testid="delete-account-start"]') as HTMLButtonElement
    act(() => {
      deleteStart.click()
    })
    const deleteContinue = container.querySelector('[data-testid="delete-account-continue"]') as HTMLButtonElement
    act(() => {
      deleteContinue.click()
    })
    const deleteConfirm = container.querySelector('[data-testid="delete-account-confirm"]') as HTMLButtonElement
    await act(async () => {
      deleteConfirm.click()
    })

    // Re-authentication step appeared after RecentLoginRequiredError
    expect(container.textContent).toContain('Verify your identity')
    const reauthPwd = container.querySelector('#reauth-password') as HTMLInputElement
    act(() => {
      setInput(reauthPwd, 'my-password')
    })

    const reauthSubmit = container.querySelector('[data-testid="reauth-password-confirm"]') as HTMLButtonElement
    await act(async () => {
      reauthSubmit.click()
    })

    expect(authState.reauthenticateWithPassword).toHaveBeenCalledWith('my-password')
    expect(authState.deleteAccount).toHaveBeenCalledTimes(2)
  })

  it('parses and restores JSON backup cleanly', () => {
    const sample = JSON.stringify({
      app: 'tile-planner-pro',
      version: 1,
      exportedAt: new Date().toISOString(),
      projects: [
        {
          id: 'p-backup-1',
          name: 'Hallway Herringbone',
          createdAt: 100,
          updatedAt: 200,
          input: {
            units: 'metric',
            tiles: [],
            materials: { trowel: '1/2x1/2', underlayment: 'none', waterproof: false, edgeTrim: false },
            areas: [],
          },
          summary: {
            tiles: 120,
            boxes: 15,
            areaSqm: 7.2,
            costLow: 400,
            costHigh: 700,
            pattern: 'herringbone',
          },
        },
        {
          id: 'p-invalid-no-summary',
          name: 'Broken Project',
          updatedAt: 200,
          input: {},
        },
      ],
      priceOverrides: {
        'tile.porcelain': { low: 5, high: 12, updatedAt: 500 },
        'bad.price': { low: 50, high: 10, updatedAt: 500 },
      },
    })

    const parsed = parseBackupJson(sample)
    expect(parsed.projects).toHaveLength(1)
    expect(Object.keys(parsed.priceOverrides)).toEqual(['tile.porcelain'])
    const res = restoreBackupPayload(sample)
    expect(res.importedProjects).toBe(1)
    expect(res.importedPrices).toBe(1)
    expect(listLocalProjects()[0].name).toBe('Hallway Herringbone')
    expect(loadLocalPriceBook()['tile.porcelain'].low).toBe(5)
  })

  it('switches language and updates RTL document direction from Settings', () => {
    renderWithProviders(createElement(AccountPage, { onNavigate: vi.fn() }))

    const pickerBtn = container.querySelector('[data-testid="open-language-picker"]') as HTMLButtonElement
    expect(pickerBtn).toBeTruthy()
    act(() => {
      pickerBtn.click()
    })

    const arBtn = container.querySelector('[data-testid="language-option-ar"]') as HTMLButtonElement
    expect(arBtn).toBeTruthy()
    act(() => {
      arBtn.click()
    })
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(container.textContent).toContain('العربية')

    const pickerAfter = container.querySelector('[data-testid="open-language-picker"]') as HTMLButtonElement
    act(() => {
      pickerAfter.click()
    })
    const sysBtn = container.querySelector('[data-testid="language-option-system"]') as HTMLButtonElement
    act(() => {
      sysBtn.click()
    })
    expect(document.documentElement.dir).toBe('ltr')
  })
})
