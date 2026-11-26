# 0002 — Feature-based architecture with thin routes

- **Status:** accepted
- **Date:** 2026-11-26

## Context

The app is small and will grow incrementally, largely through AI agents. The structure must be easy
to navigate, keep changes local, and make wrong dependencies detectable automatically rather than
by convention alone.

## Decision

- `src/app/` contains only Expo Router routes. Screens compose features and hold no business logic.
- Domain code lives in `src/features/<name>/` (`components/`, `hooks/`, `services/`, `types.ts`)
  and is exposed only through `index.ts`.
- Shared, domain-agnostic code lives in `src/components/ui/`, `src/theme/`, `src/lib/` and
  `src/hooks/`.
- Dependency direction: `app → features → shared`. Enforced by ESLint
  (`import/no-restricted-paths` and `no-restricted-imports` in `eslint.config.js`):
  - only `src/app/` imports from `src/app/`;
  - shared layers don't import from `features/`;
  - features are imported only via `@/features/<name>`.
- State starts local (`useState`/Context). State or data libraries are added only when a concrete
  need appears, with a new ADR.

## Consequences

- Each feature can be read, changed and tested in isolation, which keeps agent context small.
- Boundary violations fail `npm run lint` instead of slipping through review.
- Cross-feature imports between two features' public APIs are allowed; if that coupling grows,
  revisit (extract shared code or merge features).
