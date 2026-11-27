# 0003 — Internationalization (en, pt-BR)

- **Status:** accepted
- **Date:** 2026-11-27

## Context

Favs must support English and Brazilian Portuguese. Language follows the device by default, a
manual choice must override it and survive restarts, and changing language must not require a
restart. Everything must run in Expo Go on Android (Hermes).

## Decision

- **Libraries:** `i18next` 27 + `react-i18next` 18 (bindings, re-render on language change),
  `expo-localization` (device locales, included in Expo Go) and
  `@react-native-async-storage/async-storage` 2.2 (persisted choice, included in Expo Go).
- **Plurals on Hermes:** Hermes has no `Intl.PluralRules`, which i18next 27 requires; without it
  only `_one`/`_other` resolve, which breaks Portuguese (0 is singular in pt). `intl-pluralrules`
  is loaded before i18next and installs itself only when needed. Its CLDR data is older than
  Node's: e.g. pt `1000000` is `other` in the polyfill and `many` natively, so pt-BR defines both
  forms. `Intl.NumberFormat` and `Intl.DateTimeFormat` are supported by Hermes on Android and are
  used through i18next's built-in formatters.
- **Bundled resources, synchronous init** with a dedicated instance (`createInstance`): translations
  are ready on the first render without Suspense, in the app and in tests. Resources are typed from
  the English JSON via `CustomTypeOptions`.
- **Resolution order:** saved manual choice → device locales in the user's order (any `pt*` → pt-BR,
  any `en*` → en) → English. The saved choice is read during the splash screen, together with fonts.
  Without a manual choice, the app re-reads the device language when it returns to the foreground,
  because Android doesn't restart apps when the system language changes.
- **Storage:** AsyncStorage rather than `expo-sqlite/kv-store`: one key doesn't justify SQLite, and
  the read fits in the existing async startup gate. Revisit if SQLite is adopted for app data.
- **Enforcement:** `react/jsx-no-literals` blocks literal text in JSX; a test checks key parity and
  plural categories across languages.

## Consequences

- New UI text needs a key in every language, or tests fail.
- Tests that render translated components import `@/i18n` and pin the language. AsyncStorage needs
  its official Jest mock (`jest.setup.ts`).
- Not done yet: language selector screen; `supportedLocales` in the `expo-localization` config
  plugin, which lists the app in Android's per-app language settings but needs a development build;
  translated store metadata.
