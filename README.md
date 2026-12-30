# favs

Android app built with Expo (SDK 58), React Native and TypeScript — a study lab for AI-assisted
development practices.

## Getting started

Requirements: Node (version in `.nvmrc`) and the Expo Go app on an Android device.

```bash
npm install
npm run android  # starts the dev server in Expo Go mode: scan the QR code with Expo Go
                 # (phone and Mac on the same Wi-Fi; if it cannot connect: npx expo start --go --tunnel)
```

### Accounts and the API

Links and collections are saved in the user's account, in `favs-api`, so the app needs a Firebase
project and the API's address:

1. Copy `.env.example` to `.env`.
2. Fill in the values of a Firebase web app (Firebase console → Project settings → Your apps), with
   the Email/Password provider enabled under Authentication → Sign-in method.
3. Set `EXPO_PUBLIC_API_URL` to the address of a `favs-api` that uses the same Firebase project.
4. Restart the dev server.

For EAS builds, set the same variables as EAS environment variables (see
[docs/decisions/0011-firebase-auth.md](docs/decisions/0011-firebase-auth.md) and
[docs/decisions/0013-api-as-storage.md](docs/decisions/0013-api-as-storage.md)).

## Scripts

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm run check`     | typecheck + lint + tests (run before commits)   |
| `npm run typecheck` | `tsc --noEmit`                                  |
| `npm run lint`      | ESLint + Prettier                               |
| `npm run format`    | format all files with Prettier                  |
| `npm test`          | Jest                                            |
| `npm run apk`       | build the APK on EAS, then update `latest.json` |

## Project structure

```
src/app/         routes (Expo Router) — thin screens only
src/features/    domain code, one folder per feature, imported via its index.ts
src/components/  shared UI primitives (components/ui)
src/theme/       design tokens
src/lib/         infrastructure and utilities
src/hooks/       cross-cutting hooks
test/            route tests
docs/decisions/  architecture decision records
```

Conventions for humans and AI agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
