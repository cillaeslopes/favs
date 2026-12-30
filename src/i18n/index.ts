// Hermes (React Native's engine) has no Intl.PluralRules, which i18next needs for plurals.
// The polyfill installs itself only when the engine lacks it. Must load before i18next.
import 'intl-pluralrules'

import AsyncStorage from '@react-native-async-storage/async-storage'
import { getLocales } from 'expo-localization'
import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'

import enAbout from './locales/en/about.json'
import enAccount from './locales/en/account.json'
import enAddLink from './locales/en/add-link.json'
import enBackup from './locales/en/backup.json'
import enAllLinks from './locales/en/all-links.json'
import enCollections from './locales/en/collections.json'
import enTags from './locales/en/tags.json'
import enCommon from './locales/en/common.json'
import enHome from './locales/en/home.json'
import enLibrary from './locales/en/library.json'
import ptBRAbout from './locales/pt-BR/about.json'
import ptBRAccount from './locales/pt-BR/account.json'
import ptBRAddLink from './locales/pt-BR/add-link.json'
import ptBRBackup from './locales/pt-BR/backup.json'
import ptBRAllLinks from './locales/pt-BR/all-links.json'
import ptBRCollections from './locales/pt-BR/collections.json'
import ptBRTags from './locales/pt-BR/tags.json'
import ptBRCommon from './locales/pt-BR/common.json'
import ptBRHome from './locales/pt-BR/home.json'
import ptBRLibrary from './locales/pt-BR/library.json'
import {
  DEFAULT_NAMESPACE,
  FALLBACK_LANGUAGE,
  isSupportedLanguage,
  LANGUAGE_STORAGE_KEY,
  NAMESPACES,
  resolveDeviceLanguage,
  SUPPORTED_LANGUAGES,
  type Language,
} from './settings'

export const resources = {
  'en': {
    common: enCommon,
    home: enHome,
    addLink: enAddLink,
    allLinks: enAllLinks,
    collections: enCollections,
    tags: enTags,
    about: enAbout,
    backup: enBackup,
    account: enAccount,
    library: enLibrary,
  },
  'pt-BR': {
    common: ptBRCommon,
    home: ptBRHome,
    addLink: ptBRAddLink,
    allLinks: ptBRAllLinks,
    collections: ptBRCollections,
    tags: ptBRTags,
    about: ptBRAbout,
    backup: ptBRBackup,
    account: ptBRAccount,
    library: ptBRLibrary,
  },
} as const

export function getDeviceLanguage(): Language {
  return resolveDeviceLanguage(getLocales())
}

/** The app's i18next instance, bound to react-i18next (useTranslation) by initReactI18next. */
const i18n = createInstance()

// Resources are bundled, so init is synchronous: translations are ready on the first render
// (and in tests) without Suspense. The saved manual choice is applied by loadLanguagePreference().
i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES,
  load: 'currentOnly',
  ns: NAMESPACES,
  defaultNS: DEFAULT_NAMESPACE,
  initAsync: false,
  interpolation: { escapeValue: false }, // React already escapes.
})

/** Manual choice currently in effect; null = follow the device language. */
let manualLanguage: Language | null = null

export function getLanguage(): Language {
  return isSupportedLanguage(i18n.language) ? i18n.language : FALLBACK_LANGUAGE
}

/**
 * Applies the persisted manual choice, if any. Call once at startup, before hiding the splash.
 * Storage errors and unknown values are ignored: the app keeps the device language.
 */
export async function loadLanguagePreference(): Promise<void> {
  let saved: string | null = null
  try {
    saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    // Keep the device language.
  }
  manualLanguage = isSupportedLanguage(saved) ? saved : null
  await i18n.changeLanguage(manualLanguage ?? getDeviceLanguage())
}

/** Manual override: takes priority over the device language and persists across restarts. */
export async function setLanguage(language: Language): Promise<void> {
  manualLanguage = language
  await i18n.changeLanguage(language) // UI updates right away via react-i18next.
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language)
}

/** Removes the manual override and goes back to following the device language. */
export async function clearLanguagePreference(): Promise<void> {
  manualLanguage = null
  await AsyncStorage.removeItem(LANGUAGE_STORAGE_KEY)
  await i18n.changeLanguage(getDeviceLanguage())
}

/**
 * Re-reads the device language (Android doesn't restart the app when it changes) and applies it,
 * unless the user chose a language manually. Call when the app returns to the foreground.
 */
export async function syncWithDeviceLanguage(): Promise<void> {
  if (manualLanguage !== null) {
    return
  }
  const device = getDeviceLanguage()
  if (device !== i18n.language) {
    await i18n.changeLanguage(device)
  }
}

export { i18n }
export {
  FALLBACK_LANGUAGE,
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  resolveDeviceLanguage,
  type Language,
}
