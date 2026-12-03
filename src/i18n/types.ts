export type SupportedLocale =
  | 'en'
  | 'es'
  | 'pt-BR'
  | 'fr'
  | 'de'
  | 'it'
  | 'ja'
  | 'ko'
  | 'zh-CN'
  | 'hi'
  | 'id'
  | 'tr'
  | 'ar'

export interface LocaleOption {
  tag: SupportedLocale
  nativeName: string
  englishName: string
  dir: 'ltr' | 'rtl'
}

export const SYSTEM_DEFAULT_TAG = ''

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  { tag: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { tag: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { tag: 'pt-BR', nativeName: 'Português (Brasil)', englishName: 'Portuguese (Brazil)', dir: 'ltr' },
  { tag: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { tag: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { tag: 'it', nativeName: 'Italiano', englishName: 'Italian', dir: 'ltr' },
  { tag: 'ja', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr' },
  { tag: 'ko', nativeName: '한국어', englishName: 'Korean', dir: 'ltr' },
  { tag: 'zh-CN', nativeName: '简体中文', englishName: 'Chinese (Simplified)', dir: 'ltr' },
  { tag: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { tag: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', dir: 'ltr' },
  { tag: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', dir: 'ltr' },
  { tag: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
] as const

export function normalizeLocaleTag(rawTag: string | null | undefined): SupportedLocale | '' {
  if (!rawTag || !rawTag.trim()) return ''
  const cleaned = rawTag.trim().replace(/_/g, '-')
  const exact = SUPPORTED_LOCALES.find((l) => l.tag.toLowerCase() === cleaned.toLowerCase())
  if (exact) return exact.tag

  const langOnly = cleaned.split('-')[0].toLowerCase()
  switch (langOnly) {
    case 'in':
    case 'id':
      return 'id'
    case 'pt':
      return 'pt-BR'
    case 'zh':
      return 'zh-CN'
    default: {
      const match = SUPPORTED_LOCALES.find((l) => l.tag.toLowerCase() === langOnly)
      return match ? match.tag : ''
    }
  }
}

export function resolveLocaleFromPreference(selectedTag: string): SupportedLocale {
  const normalized = normalizeLocaleTag(selectedTag)
  if (normalized) return normalized
  if (typeof navigator !== 'undefined') {
    const candidates = [...(navigator.languages ?? []), navigator.language].filter(Boolean)
    for (const candidate of candidates) {
      const resolved = normalizeLocaleTag(candidate)
      if (resolved) return resolved
    }
  }
  return 'en'
}

export function localeDirection(locale: SupportedLocale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

export function intlLocaleFor(locale: SupportedLocale): string {
  return locale === 'en' ? 'en-US' : locale
}
