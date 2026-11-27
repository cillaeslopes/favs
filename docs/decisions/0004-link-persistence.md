# 0004 — Persist saved links with AsyncStorage

- **Status:** accepted
- **Date:** 2026-11-27

## Context

Saved links lived only in memory and were lost on restart. The app runs in Expo Go, so storage
must use a module bundled there. The data is small (a personal list of links), always read in full
for Home, and has no queries beyond "newest first".

## Decision

- **AsyncStorage**, already used for the language preference (0003). The whole list is stored
  under one key, `favs.links`, as `{ "version": 1, "links": SavedLink[] }`.
- **Read once at startup**, inside the splash-screen gate in `src/app/_layout.tsx`
  (`useStoredLinks`), and handed to `LinksProvider` as its initial state. Screens read links
  synchronously through `useLinks()`; no loading states.
- **Write before showing**: `addLink` stores the new list and only then updates state, so the UI
  never shows a link that wasn't saved. A failed write rejects, and the add-link form tells the
  user and keeps their input.
- **Defensive read**: missing, unparsable or unknown-version data gives an empty list; entries
  that aren't valid links are dropped. Reading never blocks startup.
- **No seed data**: a fresh install starts empty. The mock links used before persistence were
  removed; tests build their own fixtures.

## Consequences

- Each save rewrites the whole list. That's fine for hundreds of links; revisit (e.g.
  `expo-sqlite`) if lists grow large or need search, filtering or relations such as collections
  and tags.
- Changing `SavedLink` requires bumping `version` and migrating older data in `loadLinks`, or
  existing users lose their links.
- Collections are still mock data and not persisted.
