# 0013 — Keep links and collections in favs-api, with mandatory sign-in

- **Status:** accepted
- **Date:** 2026-12-30
- **Supersedes:** 0007 and 0012; the storage in 0004 and 0005; "sign-in is optional" in 0011

## Context

0012 planned to keep the data on the phone and sync it with `favs-api`. That means comparing
copies, recording deletions, resolving conflicts and handling several accounts on one phone: a lot
of code for an app that is normally used online. `favs-api` is now deployed over HTTPS.

## Decision

- **The API is the only place data lives.** `LinksProvider` and `CollectionsProvider` call it
  first and change what's on screen once it confirms. If it fails, nothing changes and the user is
  told. Nothing is cached on the phone.
- **Sign-in is mandatory.** `LibraryGate` (`features/library`) wraps the navigator: it shows the
  sign-in form, then loads the account's data, then the app.
- **Without a connection**, the app says so and offers to try again. It doesn't open with old data.
- **Data loads when the app opens or the user signs in.** Changes made on another phone show up the
  next time the app opens.
- **`src/lib/api.ts` is the only HTTP client for the API.** It adds the Firebase ID token and turns
  every failure into an `ApiError`, whose `status` is null when there was no answer. The address
  comes from `EXPO_PUBLIC_API_URL`.
- **Only web images.** Photos from the gallery and page screenshots (0007) are gone, because the
  API has no file storage. Their four native libraries were removed.
- **Deleting the account** checks the password, deletes the data (`DELETE /account`), then the
  Firebase account. If deleting the data fails, the account stays.

### Moving data from older versions

After sign-in, and before loading, `uploadLocalData` sends what an older version left in
AsyncStorage and then clears it.

- It uses `POST /sync` (built for 0012), which keeps dates, star colors and empty collections.
- **It can be repeated safely.** New ids are derived from the user, the type and the old id, so a
  second try sends the same items. Local data is cleared only after the API confirms everything.
- **It joins existing data.** Collections and groups match by name and links by URL. A matching
  link keeps the account's title and image, and gets the tags and collections of both.
- **Photos kept on the phone are lost.** Those links show a star.
- Items the API refuses stay in `favs.notUploaded`, and the user is told how many. No screen reads
  that key yet.
- The data goes to the first account that signs in on that phone.

## Consequences

- The app doesn't work offline, nor without a Firebase config and an API address.
- Two phones editing the same item: the last change wins.
- Tests replace `@/lib/api` with an in-memory API (`src/lib/test/fake-api.ts`, set up in
  `jest.setup.ts`). It must follow the real API's rules when they change.
- Once nobody uses the older versions, `uploadLocalData`, the local storage services and
  `POST /sync` can be removed.
