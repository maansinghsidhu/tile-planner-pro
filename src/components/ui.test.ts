// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LengthField, SizeField } from './ui'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function render(node: React.ReactElement) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root: Root = createRoot(container)
  act(() => {
    root.render(node)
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

function changeInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  act(() => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('LengthField', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.()
  })

  it('displays and edits feet in imperial mode', () => {
    const onChange = vi.fn()
    const { container, cleanup } = render(
      createElement(LengthField, {
        label: 'Room length',
        canonicalMm: 3048,
        onChange,
        units: 'imperial',
        id: 'room-len',
      }),
    )
    cleanups.push(cleanup)

    const input = container.querySelector<HTMLInputElement>('#room-len')!
    expect(input.value).toBe('10')
    expect(container.textContent).toContain('ft')

    changeInputValue(input, '12.5')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toBeCloseTo(3810, 6)
  })

  it('displays and edits metres in metric mode', () => {
    const onChange = vi.fn()
    const { container, cleanup } = render(
      createElement(LengthField, {
        label: 'Room length',
        canonicalMm: 2960,
        onChange,
        units: 'metric',
        id: 'room-len-m',
      }),
    )
    cleanups.push(cleanup)

    const input = container.querySelector<HTMLInputElement>('#room-len-m')!
    expect(input.value).toBe('2.96')
    expect(container.textContent).toContain('m')

    changeInputValue(input, '3.5')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toBeCloseTo(3500, 6)
  })
})

describe('SizeField', () => {
  const cleanups: Array<() => void> = []

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.()
  })

  it('preserves metric grout precision without rounding loss', () => {
    const onChange = vi.fn()
    const { container, cleanup } = render(
      createElement(SizeField, {
        label: 'Grout width',
        canonicalMm: 3.175,
        onChange,
        units: 'metric',
        step: 0.5,
        id: 'grout-m',
      }),
    )
    cleanups.push(cleanup)

    const input = container.querySelector<HTMLInputElement>('#grout-m')!
    expect(input.value).toBe('3.175')
    changeInputValue(input, '1.5')
    expect(onChange).toHaveBeenCalledWith(1.5)
  })

  it('displays and edits imperial grout width in inches', () => {
    const onChange = vi.fn()
    const { container, cleanup } = render(
      createElement(SizeField, {
        label: 'Grout width',
        canonicalMm: 1.5875,
        onChange,
        units: 'imperial',
        step: 0.0625,
        id: 'grout-in',
      }),
    )
    cleanups.push(cleanup)

    const input = container.querySelector<HTMLInputElement>('#grout-in')!
    expect(input.value).toBe('0.0625')
    changeInputValue(input, '0.125')
    expect(onChange.mock.calls[0][0]).toBeCloseTo(3.175, 6)
  })
})
