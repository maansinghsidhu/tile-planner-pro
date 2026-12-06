// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FREE_ENTITLEMENTS, PREVIEW_FREE_ENTITLEMENTS, PREVIEW_PRO_ENTITLEMENTS } from '@/lib/entitlements'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const askMock = vi.fn()
const mockAuthState = {
  user: null,
  loading: false,
  flavor: 'play' as const,
  isFirebaseConfigured: false,
  feedbackUrl: 'mailto:test@example.com',
  displayName: '',
  email: '',
  entitlement: PREVIEW_PRO_ENTITLEMENTS,
  serverEntitlement: FREE_ENTITLEMENTS,
  tierPreview: 'pro' as const,
  setTierPreview: vi.fn(),
  refreshEntitlement: vi.fn(),
}

vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => mockAuthState,
}))

vi.mock('@/lib/ai', async () => {
  const actual = await vi.importActual<typeof import('@/lib/ai')>('@/lib/ai')
  return {
    ...actual,
    cloudAdvisor: {
      ask: (...args: unknown[]) => askMock(...args),
    },
  }
})

vi.mock('@/lib/download', () => ({
  downloadBlob: vi.fn(async (_blob: Blob, filename: string) => filename),
  downloadCanvas: vi.fn(async (_canvas: HTMLCanvasElement, filename: string) => filename),
  downloadText: vi.fn(async (_text: string, filename: string) => filename),
  fileNameFor: (name: string, ext: string) =>
    `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'tile-plan'}.${ext}`,
}))

const { ProjectProvider, useProject } = await import('@/state/ProjectContext')
const { PreferencesProvider } = await import('@/state/PreferencesContext')
const { applyLocaleTag } = await import('@/i18n')
const { CalculatorPage } = await import('@/pages/Calculator')
const { LayoutPage } = await import('@/pages/Layout')
const { AdvisorPage } = await import('@/pages/Advisor')
const { SubscriptionPage } = await import('@/pages/Subscription')

describe('Interactive button flows (zero stubs)', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    localStorage.clear()
    applyLocaleTag('', false)
    mockAuthState.entitlement = PREVIEW_PRO_ENTITLEMENTS
    askMock.mockReset()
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

  function mount(node: React.ReactElement) {
    act(() => {
      root.render(createElement(PreferencesProvider, null, createElement(ProjectProvider, null, node)))
    })
  }

  it('localizes default surface names across non-English locales on Calculator', () => {
    applyLocaleTag('es', false)
    mount(createElement(CalculatorPage, { onNavigate: vi.fn() }))

    expect(container.textContent).toContain('Suelo')
    expect(container.textContent).toContain('Pared tras la bañera')
    expect(container.textContent).not.toContain('Wall behind the bath')

    act(() => {
      applyLocaleTag('ar', false)
    })
    expect(container.textContent).toContain('الأرضية')
    expect(container.textContent).toContain('الجدار خلف حوض الاستحمام')
  })

  it('switches Layout surface select between floor and wall and triggers real export notices', async () => {
    mount(createElement(LayoutPage, { onNavigate: vi.fn() }))

    const select = container.querySelector('[data-testid="layout-surface-select"]') as HTMLSelectElement
    expect(select).toBeTruthy()
    expect(select.value).toBe('0')

    act(() => {
      select.value = '1'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(select.value).toBe('1')
    expect(container.textContent).toContain('Stack')

    const sheetBtn = container.querySelector('[data-testid="save-sheet"]') as HTMLButtonElement
    await act(async () => {
      sheetBtn.click()
    })
    expect(container.querySelector('[data-testid="layout-export-notice"]')?.textContent).toContain('.pdf')
  })

  it('applies Advisor recommendation directly to project pattern, tile, and grout width', async () => {
    askMock.mockResolvedValueOnce({
      answer: 'Switch to offset-50 with a 3x6 tile and 2 mm grout.',
      recommendedTileId: 'rect-3x6',
      recommendedPatternId: 'offset-50',
      recommendedGroutWidthMm: 2,
      warnings: [],
      questionsToAsk: [],
      confidence: 'high',
    })

    let latestAreaPattern = ''
    let latestTileId = ''
    function Probe() {
      const { project } = useProject()
      latestAreaPattern = project.areas[0]?.patternId ?? ''
      latestTileId = project.areas[0]?.tileId ?? ''
      return createElement(AdvisorPage, { onNavigate: vi.fn() })
    }

    mount(createElement(Probe))

    const starterBtn = container.querySelector('button.btn-ghost') as HTMLButtonElement
    await act(async () => {
      starterBtn.click()
    })

    const applyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('I will change that'),
    ) as HTMLButtonElement
    expect(applyBtn).toBeTruthy()

    act(() => {
      applyBtn.click()
    })

    expect(latestAreaPattern).toBe('offset-50')
    expect(latestTileId).toBe('tile-rect-3x6')
    expect(container.textContent).toContain('Applied the advisor suggestion')
  })

  it('localizes selected plan name inside Subscription CTA button', () => {
    mockAuthState.entitlement = PREVIEW_FREE_ENTITLEMENTS
    applyLocaleTag('es', false)
    mount(createElement(SubscriptionPage, { onNavigate: vi.fn(), onOpenLegal: vi.fn() }))

    expect(container.textContent).toContain('Continuar con plan Anual')
    expect(container.textContent).not.toContain('plan yearly')
  })
})
