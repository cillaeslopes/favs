# 0005 — Collections and groups

- **Status:** accepted
- **Date:** 2026-11-27

## Context

Users can now create collections (name, icon, color) and put them in groups (just a name). Links
already record which collections they're in (`SavedLink.collectionIds`, see 0004). Collections
were mock data until now.

## Decision

- **Storage:** AsyncStorage, one key, `favs.collections`, holding
  `{ "version": 1, "collections": Collection[], "groups": CollectionGroup[] }`. Same approach as
  links (0004): read once in the splash-screen gate (`useStoredCollections`), kept in
  `CollectionsProvider`, written before state changes, defensive on read (unknown icon or color
  falls back to the default, a missing group is dropped, invalid entries are skipped).
- **Membership lives on the link**, not on the collection. A collection's link count is computed
  from the links (`countLinksByCollection`), so there's one source of truth.
- **Dependency direction:** `links` imports `collections` (the picker, `useCollections`), never
  the reverse. Screens combine both (e.g. Home passes each collection's count to `CollectionRow`).
- **Icons and colors are fixed sets**: `COLLECTION_ICONS` in the collections feature (every Lucide icon
  since 0009; older Material Symbols names are mapped on load) and
  `collectionColors` in the theme. Stored values outside them fall back on load.
- **Creating a collection from the picker**: navigation can't return a value, so the picker
  registers a one-shot callback (`whenNextCreated`) in `CollectionsProvider` before opening
  `/new-collection`. `addCollection` runs it once with the new collection, and the picker applies
  its Done handler with the checked collections plus the new one. The form cancels the request
  when it unmounts, so leaving without creating applies nothing.
- **Unique names**: collection names are unique and groups are found by name, both compared with
  `nameKey` (case, surrounding and repeated spaces ignored; accents kept). `addCollection` rejects
  a taken name (`DuplicateCollectionNameError`); `addGroup` returns the existing group instead of
  creating a second one. The rule lives in the store, so every caller gets it.
- **No seed data**: a fresh install starts with no collections or groups. The former mock
  collections are test fixtures (`mockCollections`, `mockGroups`).

## Consequences

- Deleting collections (multi-select on the Collections tab) is two writes: `deleteCollections`
  in the collections store, then the screen's `onDeleted` calls `removeFromCollections` in the
  links store (collections can't import links). If the second write fails, links keep a dangling
  id: harmless, since unknown ids aren't shown and ids are never reused. Groups are kept even
  when their last collection goes (they're hidden from the list, still offered in the picker).
- Collection actions read the latest stored data (a ref updated on every write), not the
  render's snapshot, so actions run back to back in one callback (e.g. create a group, then move
  the selection into it) don't undo each other.
- Groups are created immediately when the user creates one in the group picker, even if they then
  leave the new-collection form without saving.
- The Collections tab lists collections by group (groups A→Z, then the ungrouped; names A→Z);
  `/collection/[id]` shows a collection's links with the All links list (`collectionId` filter).
- Editing a collection (`/edit-collection/[id]`, from the edit button in a collection's header)
  reuses the new-collection form. `updateCollection` keeps the id and date and applies the same
  unique-name rule, ignoring the collection itself (so changing only the case of its name is
  fine). Editing doesn't cancel a pending `whenNextCreated` request: it never fulfils one.
- Not done yet: reordering collections; renaming and deleting groups.
