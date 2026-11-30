# 0008 — Checking for a newer APK

- **Status:** accepted
- **Date:** 2026-11-30

## Context

The app is installed from APKs built with EAS (internal distribution), not from a store, so
nothing tells users a newer build exists. The app needs a public place to learn about the newest
build: the EAS API needs a secret token, which can't ship inside the app.

## Decision

- **`latest.json` in the public repository** describes the newest build:
  `{ "version": "1.0.0", "build": 3, "url": "https://expo.dev/artifacts/eas/….apk" }`. The app
  reads it from `raw.githubusercontent.com/cillaeslopes/favs/main/latest.json`, which requires
  the repository to be public. `npm run release:latest` writes it from the newest finished
  `preview` Android build (`eas build:list`), using the build's direct APK link.
- **Versions are compared by build number.** EAS keeps the Android `versionCode` remotely and
  raises it on every build (`cli.appVersionSource: "remote"`, `autoIncrement`), so every new APK
  counts as an update without bumping `version` in app.json. Versions are shown as
  `name (build)`, e.g. `1.0.0 (3)`.
- **Installed version** comes from `expo-application` (`nativeApplicationVersion`,
  `nativeBuildVersion`). In Expo Go those are Expo Go's own (e.g. `58.0.5`), so the name comes
  from app.json and the build is unknown: the page then shows the published version without
  comparing. Expo Go is detected with `isRunningInExpoGo()` from `expo`, not
  `Constants.executionEnvironment`, which reports `bare` on Android even in Expo Go.
- **UI:** an About page (`/about`), opened by tapping the logo on Home or the subtle version
  footer at the bottom of Home (`Favs 1.0.0 (3)`). It shows the installed version and either
  "You're using the latest version", or "Download version X" with a button that opens the APK
  link in the browser (Android then offers to install it). The check runs each time the page
  opens. **A failed check counts as up to date**: no connection or a missing file isn't something
  the user can act on, so no error is shown.

- **On launch**, once the first screen shows, the app checks the same way and, when a newer build
  exists, shows a dialog ("New version available", Later / Download) that opens the APK link.
  Once per launch; silent when up to date, when the check fails and in Expo Go
  (`useUpdatePrompt`).

## Releasing a build

1. `npx eas-cli@latest build --platform android --profile preview`
2. `npm run release:latest`
3. Commit and push `latest.json` to `main`.

## Consequences

- The repository must stay public, and `latest.json` must be pushed after each build, or users
  aren't told about it.
- EAS internal-distribution artifacts expire (`expirationDate` in `eas build:list`, about two
  weeks on the current plan). After that the link in `latest.json` stops working until a newer
  build replaces it.
- GitHub caches raw files for a few minutes, so a pushed `latest.json` may take that long to be
  seen.
