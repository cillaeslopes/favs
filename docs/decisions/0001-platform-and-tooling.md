# 0001 — Platform and tooling baseline

- **Status:** accepted
- **Date:** 2026-11-26

## Context

The project is a study lab for AI-assisted development with Claude Code. It started from the
`create-expo-app` template (Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6) and is tested
on physical Android devices with Expo Go. The template targeted iOS, Android and web, and had no
lint, formatting or test setup.

## Decision

- **Android only.** `"platforms": ["android"]` in `app.json`; removed `react-dom`,
  `react-native-web`, the web config and iOS-oriented libraries (`expo-glass-effect`, `expo-symbols`,
  `@expo/ui`), plus unused `expo-web-browser` and `expo-device`.
- **Expo Go first.** Only modules bundled in Expo Go until a development build is justified.
- **License:** MIT.
- **Quality gate:** ESLint (`eslint-config-expo`) + Prettier (as an ESLint rule) + Jest 30 with
  `jest-expo` and `@testing-library/react-native`. `npm run check` runs typecheck, lint and tests,
  and must pass before any change is considered done — by humans or agents.
- The original template was kept in `example/` (git-ignored) for reference.

### Update 2026-11-27 — `expo-symbols` reinstated

`expo-symbols` was removed above as iOS-only, which was wrong for SDK 58. On Android it renders
Material Symbols in plain JavaScript: its native module is Apple-only, and on Android it loads the
Material Symbols font with `expo-font`. It's included in Expo Go. The SDK 58 docs also say
`@expo/vector-icons` is being deprecated. `expo-symbols` is therefore the icon library, wrapped by
`Icon` in `src/components/ui`. Its font is preloaded with the app fonts, through the public
`expo-symbols/androidWeights/regular` export. Rendering was confirmed on a physical Android device
in Expo Go.

## Consequences

- Agents get fast, objective feedback on every change instead of relying on review alone.
- Adding web or iOS later means reinstalling the web packages and revisiting this ADR.
- Libraries with custom native code require a development build (EAS or `expo run:android`), which
  is a deliberate step, not a default.
