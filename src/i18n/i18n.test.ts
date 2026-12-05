// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  applyLocaleTag,
  DICTIONARIES,
  formatMessage,
  localeDirection,
  normalizeLocaleTag,
  SUPPORTED_LOCALES,
} from './index'
import { en, type MessageKey } from './en'

const PLACEHOLDER_RE = /\{([a-zA-Z0-9_]+)\}/g

function placeholders(text: string): string[] {
  return Array.from(text.matchAll(PLACEHOLDER_RE), (m) => m[1]).sort()
}

describe('i18n completeness and RTL support', () => {
  it('supports all 13 target locales', () => {
    expect(SUPPORTED_LOCALES.map((l) => l.tag)).toEqual([
      'en',
      'es',
      'pt-BR',
      'fr',
      'de',
      'it',
      'ja',
      'ko',
      'zh-CN',
      'hi',
      'id',
      'tr',
      'ar',
    ])
  })

  it('normalizes legacy Indonesian and regional tags properly', () => {
    expect(normalizeLocaleTag('in')).toBe('id')
    expect(normalizeLocaleTag('in-ID')).toBe('id')
    expect(normalizeLocaleTag('pt')).toBe('pt-BR')
    expect(normalizeLocaleTag('zh_Hans_CN')).toBe('zh-CN')
    expect(normalizeLocaleTag('ar-SA')).toBe('ar')
    expect(normalizeLocaleTag('xx-UNKNOWN')).toBe('')
  })

  it('sets RTL direction exclusively for Arabic', () => {
    expect(localeDirection('ar')).toBe('rtl')
    expect(applyLocaleTag('ar', false)).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')

    for (const loc of SUPPORTED_LOCALES.filter((l) => l.tag !== 'ar')) {
      expect(localeDirection(loc.tag)).toBe('ltr')
    }
    expect(applyLocaleTag('', false)).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('has 100% key parity, non-empty values, and matching placeholders across all 13 locales', () => {
    const enKeys = Object.keys(en) as MessageKey[]
    for (const loc of SUPPORTED_LOCALES) {
      const dict = DICTIONARIES[loc.tag]
      expect(Object.keys(dict).sort()).toEqual([...enKeys].sort())
      for (const key of enKeys) {
        const val = dict[key]
        expect(val.trim().length, `Empty value for ${loc.tag}.${key}`).toBeGreaterThan(0)
        expect(placeholders(val), `Placeholder mismatch for ${loc.tag}.${key}`).toEqual(
          placeholders(en[key]),
        )
      }
      if (loc.tag !== 'en') {
        expect(formatMessage(loc.tag, 'navSettings')).not.toBe(en.navSettings)
        expect(formatMessage(loc.tag, 'defaultAreaFloor')).not.toBe(en.defaultAreaFloor)
        expect(formatMessage(loc.tag, 'defaultAreaWallBath')).not.toBe(en.defaultAreaWallBath)
        expect(formatMessage(loc.tag, 'canvasWholeTileLabel')).not.toBe(en.canvasWholeTileLabel)
        expect(formatMessage(loc.tag, 'canvasCutTileLabel')).not.toBe(en.canvasCutTileLabel)
      }
    }
  })
})
