# 0015 — Sharing collections and groups with a link

- **Status:** accepted
- **Date:** 2026-12-30

## Context

A collection could only be shared as text with its links. People want to send a collection, or a
group of them, through WhatsApp, so that the other person can see it, keep following it or copy it.

## Decision

- **A web address**: `<API>/s/<token>`. WhatsApp only makes `http(s)` addresses tappable, not
  `favsapp://`. The token is random (128 bits): whoever has the link can see the content, without
  an invitation, and nobody can guess it.
- **It opens the app when installed** (Android App Links: `intentFilters` in `app.json`, and
  `/.well-known/assetlinks.json` in `favs-api` with the fingerprint of the APK's certificate). The
  route has the same path, `src/app/s/[token].tsx`. Otherwise the browser shows a read-only page
  served by `favs-api`, with buttons to open and to download the app.
- **Always the original**: the API answers with the owner's current data. "Save to view" keeps only
  a reference, listed in the Collections tab under "Shared with me".
- **"Make a copy"** creates new collections, links (and group) in the account, unrelated to the
  original. Names already taken get a number, e.g. `Recipes (2)`.
- **One link per collection or group**, until the owner stops sharing. That breaks the link for
  everyone, including who saved it; sharing again creates another one. Copies stay.
- The system share sheet is used, not WhatsApp's own address, so any app works.
- The `shares` feature imports `collections` and `links`, never the reverse. `LinkCard` without
  `onEdit` is read-only.

## Consequences

- Sharing a group includes collections and links added to it later.
- A shared collection shows its links' titles, addresses, images and tags. The API never sends the
  owner's identity or the names or ids of their other collections.
- App Links only work in an APK built after this change: neither in Expo Go nor in older versions.
  In Expo Go, open `exp://<computer>:8081/--/s/<token>`.
- If the API moves to another domain, or the APK is signed with another key, change `app.json` and
  `assetlinks.json`. Links already sent point to the old domain.
- What was saved to view needs a connection to open, like everything else (0013).
