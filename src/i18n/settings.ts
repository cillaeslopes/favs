import type { Locale } from 'expo-localization'

export const SUPPORTED_LANGUAGES = ['en', 'pt-BR'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

export const FALLBACK_LANGUAGE: Language = 'en'

export const NAMESPACES = [
  'common',
  'home',
  'addLink',
  'allLinks',
  'collections',
  'tags',
  'about',
  'account',
  'library',
  'shares',
] as const
export const DEFAULT_NAMESPACE = 'common'

/** AsyncStorage key of the manual language choice. Absent = follow the device. */
export const LANGUAGE_STORAGE_KEY = 'favs.language'

export function isSupportedLanguage(value: unknown): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language)
}

/**
 * Picks the app language from the device locales, in the user's order of preference:
 * any Portuguese (pt, pt-BR, pt-PT…) → pt-BR, any English → en. If no locale is supported,
 * falls back to English.
 */
export function resolveDeviceLanguage(
  locales: readonly Pick<Locale, 'languageTag' | 'languageCode'>[]
): Language {
  for (const locale of locales) {
    const code = (
      locale.languageCode ?? locale.languageTag.split('-')[0]
    ).toLowerCase()
    if (code === 'pt') {
      return 'pt-BR'
    }
    if (code === 'en') {
      return 'en'
    }
  }
  return FALLBACK_LANGUAGE
}
