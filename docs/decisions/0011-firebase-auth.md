# 0011 — Optional sign-in with Firebase Authentication (email and password)

- **Status:** accepted; sign-in became mandatory, and accounts hold the data, in 0013
- **Date:** 2026-12-30

## Context

We want users to be able to sign in to Favs with Firebase. The app runs in Expo Go (0001), so only
modules bundled there can be used, and all data (links, collections, settings) lives on the device
(0004, 0005).

- **`@react-native-firebase`** and **Google sign-in** need custom native code, so they can't run in
  Expo Go (the same limit 0010 hit for Google Drive).
- **The Firebase JS SDK** (`firebase`, 12.0 or newer for Expo) is plain JavaScript. It works in
  Expo Go, with email/password auth and the session kept in AsyncStorage.

## Decision

- **Firebase JS SDK, email and password only.** Sign in, create an account, sign out and send a
  password reset email (in the app language). Installed with `npx expo install firebase`. The
  default Metro config is enough.
- **Sign-in is optional, and only for authentication.** Nothing is uploaded or synced: links and
  collections stay local whether or not the user is signed in. Data sync (e.g. Firestore) is a
  separate decision.
- **Layers:**
  - `src/lib/firebase.ts` creates the Firebase app and Auth lazily (`getFirebaseAuth()`), with
    `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })`, so the
    session survives restarts.
  - `features/auth` holds everything else. Its services wrap the Firebase calls and turn Firebase
    error codes into `AuthErrorCode`s the UI can explain. `AuthProvider`/`useAuth` share the
    session state: `unavailable`, `loading`, `signedOut` or `signedIn`. `AccountView` is the
    Account tab (`/account`), the fourth tab after Home, Collections and Tags.
- **Config comes from environment variables**: `EXPO_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`,
  `_PROJECT_ID` and `_APP_ID`. They're in `.env` locally (git-ignored, template in `.env.example`)
  and are EAS environment variables for builds (`npx eas-cli@latest env:create`, for the
  `preview` and `production` environments). The Firebase web config isn't secret (security comes
  from Auth and the project's rules), but the repository may be public, so it stays out of git.
- **Without a config, accounts are `unavailable`.** The app works as before and the Account tab
  isn't rendered (not rendering a `TabTrigger` removes the tab). A fork or a build without the variables needs no Firebase project.
- **Not in the splash gate.** Nothing needs the session to render, so `AuthProvider` restores it
  after the splash and screens show `loading` until Firebase reports it.
- **Typings:** `@firebase/auth` lists its `types` export condition before `react-native`, so
  TypeScript sees the web typings, which lack `getReactNativePersistence`. Metro still loads the
  React Native build. `src/lib/firebase-auth-react-native.d.ts` declares that one export. A
  tsconfig `paths` entry won't do, because Expo applies `paths` to Metro and Jest too, and they
  would then load the `.d.ts` file as code.

## Consequences

- To use accounts, someone must create a Firebase project, register a web app, enable the
  Email/Password provider and set the four variables (see the README).
- Any email can register. With email enumeration protection (Firebase's default), a wrong email
  and a wrong password give the same error, and a password reset "succeeds" for unknown emails.
  The screen's wording reflects that.
- Google Play requires apps that create accounts to let users delete them in the app (done, see
  the addendum) and to give a web link to request deletion. The web link isn't done yet, and is
  needed before publishing on Play.
- Email verification isn't required yet.
- Google sign-in would mean leaving Expo Go for a development build (`@react-native-firebase` or
  `@react-native-google-signin`), with a Google Cloud OAuth client and the signing key's SHA-1.
  Revisit it together with 0010 (Drive backups).
- Syncing data per account (Firestore) will need its own ADR: migrating local data, offline use
  and conflicts.

## Addendum (2026-12-30): deleting the account

- Signed in, the Account screen offers **Delete account**. It's a second step that asks for the
  password, then calls `deleteAccount`: `reauthenticateWithCredential` with that password, then
  `deleteUser`. Firebase only deletes accounts that signed in recently
  (`auth/requires-recent-login`), so checking the password right before deleting avoids that
  error. A wrong password deletes nothing.
- Deleting removes the Firebase account only. Links and collections stay on the phone, as they
  were never tied to the account, and the screen says so before the user confirms.
- After deletion Firebase signs out, and the screen goes back to the sign-in form.
