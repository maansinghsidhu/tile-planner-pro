import { useSyncExternalStore } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { en, type MessageKey, type Messages } from './en'
import { es } from './locales/es'
import { ptBR } from './locales/ptBR'
import { fr } from './locales/fr'
import { de } from './locales/de'
import { it } from './locales/it'
import { ja } from './locales/ja'
import { ko } from './locales/ko'
import { zhCN } from './locales/zhCN'
import { hi } from './locales/hi'
import { id } from './locales/id'
import { tr } from './locales/tr'
import { ar } from './locales/ar'
import {
  intlLocaleFor,
  localeDirection,
  normalizeLocaleTag,
  resolveLocaleFromPreference,
  SUPPORTED_LOCALES,
  SYSTEM_DEFAULT_TAG,
  type SupportedLocale,
} from './types'

export * from './types'
export type { MessageKey, Messages }

export const LOCALE_STORAGE_KEY = 'tpp.locale.v1'

export const DICTIONARIES: Record<SupportedLocale, Messages> = {
  en,
  es,
  'pt-BR': ptBR,
  fr,
  de,
  it,
  ja,
  ko,
  'zh-CN': zhCN,
  hi,
  id,
  tr,
  ar,
}

interface AppLocalePluginInterface {
  getLocale(): Promise<{ tag: string }>
  setLocale(opts: { tag: string }): Promise<{ tag: string }>
  getLaunchRoute(): Promise<{ route: string }>
}

const AppLocale = registerPlugin<AppLocalePluginInterface>('AppLocale')

type Listener = () => void
const listeners = new Set<Listener>()

function readStoredTag(): string {
  try {
    if (typeof localStorage === 'undefined') return SYSTEM_DEFAULT_TAG
    return normalizeLocaleTag(localStorage.getItem(LOCALE_STORAGE_KEY))
  } catch {
    return SYSTEM_DEFAULT_TAG
  }
}

let currentSelectedTag: string = readStoredTag()
let currentLocale: SupportedLocale = resolveLocaleFromPreference(currentSelectedTag)

function syncDocumentAttributes(locale: SupportedLocale): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.lang = intlLocaleFor(locale)
  root.dir = localeDirection(locale)
}

syncDocumentAttributes(currentLocale)

function notifyListeners(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function getSelectedLocaleTag(): string {
  return currentSelectedTag
}

export function getCurrentLocale(): SupportedLocale {
  return currentLocale
}

export function applyLocaleTag(rawTag: string, syncNative = true): SupportedLocale {
  const normalized = normalizeLocaleTag(rawTag)
  currentSelectedTag = normalized
  currentLocale = resolveLocaleFromPreference(normalized)
  try {
    if (typeof localStorage !== 'undefined') {
      if (normalized) localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
      else localStorage.removeItem(LOCALE_STORAGE_KEY)
    }
  } catch {
    /* ignore storage errors */
  }
  syncDocumentAttributes(currentLocale)
  if (syncNative) {
    void AppLocale.setLocale({ tag: normalized }).catch(() => {
      /* web or test environment without native plugin */
    })
  }
  notifyListeners()
  return currentLocale
}

export async function syncNativeLocaleOnBoot(): Promise<void> {
  try {
    const res = await AppLocale.getLocale()
    const nativeTag = normalizeLocaleTag(res?.tag)
    if (Capacitor.isNativePlatform()) {
      if (nativeTag !== currentSelectedTag) {
        applyLocaleTag(nativeTag, false)
      }
    } else if (nativeTag && nativeTag !== currentSelectedTag) {
      applyLocaleTag(nativeTag, false)
    }
  } catch {
    /* web or test environment without native plugin */
  }
}

export async function consumeNativeLaunchRoute(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return ''
  try {
    const res = await AppLocale.getLaunchRoute()
    return typeof res?.route === 'string' ? res.route : ''
  } catch {
    return ''
  }
}

export function formatMessage(
  locale: SupportedLocale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[locale] ?? en
  let text = dict[key] ?? en[key]
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v))
    }
  }
  return text
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  return formatMessage(currentLocale, key, vars)
}

export function displayNameForLocaleTag(tag: string, systemDefaultLabel: string): string {
  const normalized = normalizeLocaleTag(tag)
  if (!normalized) return systemDefaultLabel
  return SUPPORTED_LOCALES.find((l) => l.tag === normalized)?.nativeName ?? systemDefaultLabel
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useI18n() {
  const locale = useSyncExternalStore(subscribe, getCurrentLocale, getCurrentLocale)
  const selectedTag = useSyncExternalStore(subscribe, getSelectedLocaleTag, getSelectedLocaleTag)

  return {
    locale,
    selectedTag,
    dir: localeDirection(locale),
    intlLocale: intlLocaleFor(locale),
    setLocaleTag: (tag: string) => applyLocaleTag(tag, true),
    t: (key: MessageKey, vars?: Record<string, string | number>) => formatMessage(locale, key, vars),
  }
}
