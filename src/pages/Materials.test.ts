// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectProvider } from '@/state/ProjectContext'
import { MaterialsPage } from './Materials'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    entitlement: { syncAllowed: false },
  }),
}))

function renderMaterials() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root: Root = createRoot(container)
  act(() => {
    root.render(
      createElement(
        ProjectProvider,
        null,
        createElement(MaterialsPage, { onNavigate: () => {} }),
      ),
    )
  })
  return {
    container,
    cleanup: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}

function setSelect(select: HTMLSelectElement, value: string) {
  act(() => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

function clickButton(button: HTMLButtonElement) {
  act(() => {
    button.click()
  })
}

describe('MaterialsPage controls', () => {
  let cleanup: (() => void) | null = null

  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    cleanup?.()
    cleanup = null
  })

  it('wires trowel, underlayment, waterproof, and edgeTrim to project state', () => {
    const rendered = renderMaterials()
    cleanup = rendered.cleanup
    const { container } = rendered

    const trowelSelect = container.querySelector<HTMLSelectElement>('#materials-trowel')!
    const underlaymentSelect = container.querySelector<HTMLSelectElement>('#materials-underlayment')!
    const waterproofSwitch = container.querySelector<HTMLButtonElement>(
      'button[role="switch"][aria-label="Waterproofing membrane"]',
    )!
    const trimSwitch = container.querySelector<HTMLButtonElement>(
      'button[role="switch"][aria-label="Edge trim or bullnose"]',
    )!

    expect(trowelSelect.value).toBe('1/2x1/2')
    expect(underlaymentSelect.value).toBe('cement-board')
    expect(waterproofSwitch.getAttribute('aria-checked')).toBe('false')
    expect(trimSwitch.getAttribute('aria-checked')).toBe('false')

    // Default state: waterproofing and trim are off.
    expect(container.textContent).not.toContain('of membrane')
    expect(container.textContent).not.toContain('of edge')

    // Toggle waterproofing on -> membrane line appears immediately.
    clickButton(waterproofSwitch)
    expect(waterproofSwitch.getAttribute('aria-checked')).toBe('true')
    expect(container.textContent).toContain('of membrane')

    // Toggle edge trim on -> trim line appears immediately.
    clickButton(trimSwitch)
    expect(trimSwitch.getAttribute('aria-checked')).toBe('true')
    expect(container.textContent).toContain('of edge')

    // Switch trowel to 3/4x9/16 -> thinset mortar bags increase from 5 to 7.
    expect(container.textContent).toContain('5 bags of 50 lb')
    setSelect(trowelSelect, '3/4x9/16')
    expect(trowelSelect.value).toBe('3/4x9/16')
    expect(container.textContent).toContain('7 bags of 50 lb')

    // Switch underlayment to levelling -> levelling compound appears.
    setSelect(underlaymentSelect, 'levelling')
    expect(underlaymentSelect.value).toBe('levelling')
    expect(container.textContent).toContain('Levelling compound')

    // Switch underlayment to none -> advisor warns about missing underlayment.
    setSelect(underlaymentSelect, 'none')
    expect(underlaymentSelect.value).toBe('none')
    expect(container.textContent).toContain('No underlayment is set')
  })
})
