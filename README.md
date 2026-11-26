# favs

Android app built with Expo (SDK 58), React Native and TypeScript — a study lab for AI-assisted
development practices.

## Getting started

Requirements: Node (version in `.nvmrc`) and the Expo Go app on an Android device.

```bash
npm install
npm start        # scan the QR code with Expo Go
```

## Scripts

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run check`     | typecheck + lint + tests (run before commits) |
| `npm run typecheck` | `tsc --noEmit`                                |
| `npm run lint`      | ESLint + Prettier                             |
| `npm run format`    | format all files with Prettier                |
| `npm test`          | Jest                                          |

## Project structure

```
src/app/         routes (Expo Router) — thin screens only
src/features/    domain code, one folder per feature, imported via its index.ts
src/components/  shared UI primitives (components/ui)
src/theme/       design tokens
src/lib/         infrastructure and utilities
src/hooks/       cross-cutting hooks
__tests__/       route tests
docs/decisions/  architecture decision records
```

Conventions for humans and AI agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
