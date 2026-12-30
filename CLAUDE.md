# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The project rules, commands, architecture and conventions are in AGENTS.md (shared with other agents) and apply in full:

@AGENTS.md

## Running a subset

```bash
npx jest src/components/ui/test/text-test.tsx        # one test file
npx jest -t "applies the given variant"              # tests whose name matches
npx eslint src/theme                                 # lint a path (same config as npm run lint)
npx expo export --platform android --output-dir <tmp> # bundle check without a device
```

Use a scratch directory for `--output-dir`, not the repo. Bundling is the only way to check that Metro resolves modules and assets, because no emulator or adb is installed.

## How the pieces fit

- **Startup** (`src/app/_layout.tsx`): `SplashScreen.preventAutoHideAsync()` at module scope → in parallel, `useFonts(fontAssets)` and `loadLanguagePreference()` → hide the splash when both are done → `ThemeProvider value={navigationTheme}` wraps `AuthProvider`, then `LibraryGate`, which wraps the navigator. An `AppState` listener calls `syncWithDeviceLanguage()` on foreground. New startup work that needs no network belongs in the splash gate.
- **Account data** (`src/features/library`): `LibraryGate` waits for the Firebase session, shows the sign-in form if there is none, moves data left by older versions to the account (`uploadLocalData`), loads everything from favs-api, and only then renders `CollectionsProvider` and `LinksProvider` with the app inside. Screens can therefore assume a signed-in user and loaded data (see `docs/decisions/0013-api-as-storage.md`).
- **i18n** (`src/i18n/index.ts`): importing `@/i18n` creates and initializes the app's i18next instance synchronously, with bundled resources and the device language, and binds it to react-i18next. Components only use `useTranslation`. A test that renders translated components must import `@/i18n` itself, or `useTranslation` warns `NO_I18NEXT_INSTANCE` and renders keys.
- **Theme layers** (`src/theme`): `palette.ts` holds the raw values. `colors.ts` maps them to semantic roles, which is what code uses. `typography.ts` holds the font family, font files and type scale. `navigation.ts` derives the Expo Router theme from those. `index.ts` is the public surface (`@/theme`). The `Text` primitive in `src/components/ui` is what applies typography and colors to content.
- **Static config outside the theme**: `app.json` can't import TS. The splash background (`#5E17EB`), the adaptive-icon background (`#FFFFFF`) and `userInterfaceStyle: "light"` are duplicated there. Update them by hand when the palette changes.
- **Architecture rules are enforced by lint**, not just documented (`eslint.config.js`): layer boundaries, feature public APIs, the ban on importing `Text` from `react-native`, and the ban on color literals outside `src/theme`. If lint blocks a change, fix the design instead of disabling the rule.

## Gotchas

- In `require()` calls for assets, use **relative paths** (e.g. `require('../../assets/fonts/…')`), not `@/assets/*`. Jest's `jest-expo` mapper resolves `@/` to `src/`, so `@/assets/...` breaks tests even though Metro and tsc accept it.
- The icon and splash PNGs in `assets/images/` were generated from `assets/favs-ico.png` and `assets/logo-revert.svg`. Margins were sized for Android's adaptive-icon safe zone, and the splash `imageWidth` (170) is sized to fit the 192dp circle shown on Android 12+. Keep these constraints if the images change.
- The app icon and splash don't show in Expo Go. They only appear in a development or production build.
- `npx expo lint` installs ESLint on first run if no config exists. The config exists, so it's safe to run.
- **Typed routes go stale** when routes are added, renamed or removed: `tsc` rejects the new hrefs until `.expo/types/router.d.ts` is regenerated, which only the dev server does. Start `CI=1 npx expo start` until it prints "Waiting on", stop it, then re-run the typecheck.
- Tabs are built with the headless `expo-router/ui` components (`src/app/(tabs)/_layout.tsx` and `src/components/app-tab-bar.tsx`), not `NativeTabs`. Don't spread `TabTriggerSlotProps` onto `Pressable`: its `ref` type doesn't match on RN 0.88. Pick `isFocused`, `onPress` and `onLongPress` instead.
