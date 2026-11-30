# 0009 — Lucide for collection icons

- **Status:** accepted
- **Date:** 2026-11-30

## Context

Collection icons were a fixed set of 44 Material Symbols, like every other icon in the app
(`Icon`, through `expo-symbols`). We want collections to have an outlined look of their own,
from [Lucide](https://lucide.dev), chosen from a hand-picked list. The app runs in Expo Go, and
collection icons are stored with each collection and written to `.fav` export files (0005,
0006).

## Decision

- **Lucide's icon font, from `lucide-static`** (pinned to an exact version: its font, name table
  and tags must match). Every icon is a character of `lucide.ttf`, loaded with the app's other
  fonts (`FontFamily.icons` in `src/theme/typography.ts`) and drawn as text. Fonts load at
  runtime in Expo Go, so no development build is needed. The rest of the app keeps Material
  Symbols through `Icon`.
  - Tried first: `lucide-react-native`, one SVG component per icon. Offering every icon meant
    bundling ~2,000 components: Android's JS bundle grew from 3.4 MB to 5.3 MB, and they were
    all created when the collections feature loaded. With the font, the JS bundle is 3.6 MB (the
    name table and tags) plus the 1 MB font as an asset, and a grid of icons is a grid of
    characters instead of SVG trees.
  - Trade-off: the stroke width is the font's (2 px, Lucide's default) and can't be changed.
- **Curated groups decide what's offered.** `COLLECTION_ICON_GROUPS` in
  `collections/icons.ts` lists the icons users can pick, in groups of related icons (each with a
  translated title, `collections:iconGroups.<id>`); `COLLECTION_ICON_CHOICES` is all of them, and
  the first group is the form's main row. Adding an icon is one line in a group (its Lucide name,
  type-checked) plus its name in every language (`collections:icons.<name>`, enforced by a
  test).
  - Tried before: offering all ~2,000 Lucide icons. Too many to browse.
- **Collections store Lucide's icon name** (`paw-print`), and only icons that are offered.
  `CollectionIconName` is the groups' icons, and `toCollectionIcon` checks every icon loaded from
  storage or imported from a `.fav` file. It reads older names as their current Lucide name first:
  pre-Lucide Material names (`restaurant`, through `LEGACY_ICONS`), component-style names
  (`PawPrint`) and Lucide aliases of renamed icons (`music` → `eighth-notes`, through
  `font/codepoints.json`, where an alias shares its icon's character). If that icon isn't in the
  groups (removed from them, never offered, or unknown), the collection gets `folder`. So removing
  an icon from the groups is always safe, and `getIconGlyph` draws a folder for anything
  unavailable as a last guard.
- **Choosing:** the form shows a search field and a single row: the main icons
  (`MAIN_COLLECTION_ICONS`: `folder`, `heart`, `star`, `sparkles`, `lightbulb`, plus the chosen
  one if it's another), or the best matches while searching, and a purple "+" that opens all the
  choices in a sheet: each group under its title while browsing, the matches by relevance (no
  titles) while searching. The grid is virtualized with fixed row heights (`icon-grid.ts`), so
  rows are placed without measuring.
- **Names and search.** Every choice has a translated name (`collections:icons.<name>`), used by
  screen readers and search (pt-BR "coração" finds `heart`). An icon outside the choices (saved
  before the list changed) is named by its Lucide name in words (`paw-print` → "Paw print"). Search also matches Lucide's
  keywords (`tags.json`: "love" finds `heart`), ranked after names that start with the query and
  never inside a word. Ties go to the shorter name, so the simplest icon comes first.
- **Drawn in one place.** `CollectionIcon` (white symbol on the colored square) and
  `CollectionGlyph` (the symbol alone) are the only components that render them. Glyphs are
  decorative; labels stay on the pressables around them.
- **Jest** can't load assets from `node_modules`: `lucide-static/font/lucide.ttf` is mapped to
  `jest.asset-stub.js` (`moduleNameMapper` in `package.json`).

## Consequences

- Two icon sets live side by side: Material Symbols for UI, Lucide for collections.
- Lucide's keywords are English only; names are translated.
- The font and tables still hold every Lucide icon (1 MB font, ~0.2 MB of JS), whatever the
  length of the list: any icon can be offered later without a new dependency.
- Removing an icon from the groups turns collections that use it into folders, on their next
  load. Code that names it (tests, sample data) stops compiling, which shows where it was used.
- Upgrading `lucide-static` updates the font and tables together. Renamed icons keep working
  through aliases; the groups and `LEGACY_ICONS` are typed as Lucide names, so `tsc` fails if an
  upgrade removes one.
