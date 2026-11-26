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

## Consequences

- Agents get fast, objective feedback on every change instead of relying on review alone.
- Adding web or iOS later means reinstalling the web packages and revisiting this ADR.
- Libraries with custom native code require a development build (EAS or `expo run:android`), which
  is a deliberate step, not a default.
