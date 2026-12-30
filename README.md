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

### Accounts (optional)

Sign-in uses Firebase Authentication (email and password). Without a Firebase config the app
works as before, without the Account tab. To turn it on, copy `.env.example` to `.env` and
fill in the values of a Firebase web app (Firebase console → Project settings → Your apps), with
the Email/Password provider enabled under Authentication → Sign-in method. Restart the dev server
after editing `.env`. For EAS builds, set the same variables as EAS environment variables (see
[docs/decisions/0011-firebase-auth.md](docs/decisions/0011-firebase-auth.md)).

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
__tests__/       route tests
docs/decisions/  architecture decision records
```

Conventions for humans and AI agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
