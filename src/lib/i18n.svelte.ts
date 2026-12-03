import { browser } from '$app/env'
import { fr as frDateLocale, enUS as enDateLocale, de as deDateLocale } from 'date-fns/locale'
import type { Locale as DateFnsLocale } from 'date-fns'
import fr from '../messages/fr.json'
import en from '../messages/en.json'
import de from '../messages/de.json'

export const locales = ['fr', 'en', 'de'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'fr'

const LOCALE_STORAGE_KEY = 'chrysalide-locale'
const messagesByLocale: Record<Locale, unknown> = { fr, en, de }

function resolveFromNavigator(): Locale | undefined {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const short = lang.split('-')[0]?.toLowerCase()
    if (locales.includes(short as Locale)) return short as Locale
  }
  return undefined
}

function loadInitialLocale(): Locale {
  if (!browser) return defaultLocale
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
  if (stored && locales.includes(stored as Locale)) return stored as Locale
  return resolveFromNavigator() ?? defaultLocale
}

function readPath(source: unknown, path: string): string | undefined {
  const value = readPathRaw(source, path)
  return typeof value === 'string' ? value : undefined
}

function readPathRaw(source: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined,
      source
    )
}

class I18n {
  locale = $state<Locale>(loadInitialLocale())

  setLocale(locale: Locale) {
    this.locale = locale
    if (browser) localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  }

  t = (path: string): string => {
    return (
      readPath(messagesByLocale[this.locale], path) ??
      readPath(messagesByLocale[defaultLocale], path) ??
      path
    )
  }

  /** Translation with `{name}` placeholders filled from `params`. */
  tf = (path: string, params: Record<string, string | number>): string =>
    this.t(path).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match
    )

  /** Non-string values (arrays, objects) at a translation path, e.g. a template's milestone list. */
  raw = <T>(path: string): T | undefined => {
    return (readPathRaw(messagesByLocale[this.locale], path) ??
      readPathRaw(messagesByLocale[defaultLocale], path)) as T | undefined
  }
}

export const i18n = new I18n()

const dateLocales: Record<Locale, DateFnsLocale> = {
  fr: frDateLocale,
  en: enDateLocale,
  de: deDateLocale,
}

export function getDateLocale(locale: Locale): DateFnsLocale {
  return dateLocales[locale] ?? frDateLocale
}
