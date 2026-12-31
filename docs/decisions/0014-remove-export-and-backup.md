# 0014 — Remove export, import and backup

- **Status:** accepted
- **Date:** 2026-12-30
- **Supersedes:** 0006 and 0010

## Context

Export, import and backups existed because links lived only on the phone. Since 0013 they are saved
in the user's account, so changing phones only takes signing in.

## Decision

- Remove the Export and Import buttons, the Backup screen and its reminder.
- Remove the libraries only they used: `expo-notifications`, `expo-sharing` and
  `@react-native-community/datetimepicker`. `expo-file-system` stays, to delete the photos older
  versions kept (0013).

## Consequences

- Users can't get a copy of their links as a file, nor open the `.fav` files they already have.
  The share button of a collection still sends its links as text (a link since 0015).
- Reminders scheduled by older versions stop once the app is updated: the code that shows them is
  no longer in it. In Expo Go they continue, because Expo Go includes that code.
- `POST /links/import` in `favs-api` is no longer used by the app.
