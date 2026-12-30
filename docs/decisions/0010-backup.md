# 0010 — Backups: reminder and share sheet (no automatic Google Drive upload yet)

- **Status:** superseded by 0014
- **Date:** 2026-11-30

## Context

Users want their links backed up to Google Drive regularly, like WhatsApp does: a "back up now"
button and a scheduled backup (on/off, how often, at what time), using the export file format
(0006). The app runs in Expo Go (0001), so only Expo Go's native modules are available.

Two platform limits shape the options:

- **Uploading to someone's Google Drive needs Google sign-in**, and the supported Google sign-in
  libraries "can't be used in Expo Go because they require custom native code". That means a
  development build instead of Expo Go, plus a Google Cloud project (Drive API, OAuth client IDs
  with the signing key's SHA-1, consent screen; free of charge).
- **Android doesn't run background work at an exact time.** `expo-background-task` runs when the
  system decides (at least 15 minutes apart, with battery and network, not after the user kills
  the app). Only a notification can fire at a chosen time.

## Decision

- **Back up now** makes the backup file and opens the system share sheet, where the user picks
  Google Drive (or anywhere). The file is the export format (0006) with every link, newest first,
  and its collections and groups: `favs-backup-YYYY-MM-DD.fav`. Restoring is importing it.
- **Scheduled backup is a reminder**: a local notification (`expo-notifications`, available in
  Expo Go) repeating every day, every week (on a chosen weekday) or every month (on a day 1–28, so
  it exists every month), at a chosen time (`@react-native-community/datetimepicker`). Tapping it
  opens the Backup screen, which starts a backup. One reminder is scheduled
  (`favs-backup-reminder`); changing the settings replaces it, turning backups off cancels it,
  and Android keeps it across restarts. Turning backups on asks for permission to notify (with a
  notification channel first, which Android 13+ needs to show the prompt); if it's refused, the
  screen explains and offers Android settings.
- Settings (and the last backup's date) are stored in AsyncStorage (`favs.backup`), read
  defensively like other data (0004).
- The Backup screen (`/backup`) is opened from a button at the bottom of Home.

## Not done yet

- **Automatic upload to Google Drive** (WhatsApp-like, into Drive's hidden `appDataFolder` with
  the `drive.appdata` scope) and **background backups** (`expo-background-task`, "around" the
  chosen time). They need a development build and the Google Cloud setup above.
- **Opening `.fav` files with Favs** ("Open with", "Share to Favs"): intent filters in the app's
  manifest, which Expo Go can't add (see 0006). Also needs a development build.

## Consequences

- A backup needs the user: tap the reminder, then choose where to save in the share sheet. Favs
  can't tell whether the file was saved; "last backup" is when the file was made.
- Reminders are delivered at about the chosen time (Android's default, inexact delivery); exact
  alarms would need a permission Android 14+ denies by default.
- Moving to a development build later keeps this screen and format: the share step would become
  an upload.
