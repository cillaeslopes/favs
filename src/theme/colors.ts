import { palette } from './palette';

/**
 * Semantic color tokens — what components use.
 *
 * Contrast (WCAG) of the main text/background pairs, for reference:
 * - text on background/surface: ~16:1
 * - textSecondary on background/surface: ~5:1 (on primarySubtle only 4.3:1 — large text only)
 * - primary on background/surface: ~7:1; onPrimary on primary: 7.5:1
 * - onAccent on accent: 10.7:1
 * - danger on background/surface: ~6.5:1
 * - accent (yellow) on light backgrounds: 1.6:1 — never use it for text or icons on light surfaces.
 */
export const colors = {
  // Surfaces
  background: palette.offWhite, // screen background
  surface: palette.white, // cards, sheets, headers
  border: palette.lightGray,
  backdrop: palette.inkScrim, // dims the screen behind modals and sheets

  // Text
  text: palette.ink,
  textSecondary: palette.gray,

  // Brand
  primary: palette.purple, // main actions, links, active states
  primaryPressed: palette.deepPurple, // pressed/emphasis variant of primary
  primarySubtle: palette.lightPurple, // tinted backgrounds, selected items
  onPrimary: palette.white, // text/icons on primary or primaryPressed

  accent: palette.yellow, // highlights, favorites, badges (background only)
  accentSubtle: palette.lightYellow, // soft highlight backgrounds
  onAccent: palette.ink, // text/icons on accent or accentSubtle

  // Feedback
  danger: palette.red, // validation errors and destructive actions (text, icons, borders)
} as const;

export type ColorToken = keyof typeof colors;

/**
 * Fill colors of the star shown when a link has no image. Each link keeps one, picked at random.
 * They exclude the logo colors (primary purple, accent yellow): the star's outline is the accent.
 */
export const placeholderColors = {
  red: palette.red,
  tangerine: palette.tangerine,
  pink: palette.pink,
  green: palette.green,
  teal: palette.teal,
  blue: palette.blue,
} as const;

export type PlaceholderColor = keyof typeof placeholderColors;

export const PLACEHOLDER_COLORS = Object.keys(placeholderColors) as PlaceholderColor[];

export function isPlaceholderColor(value: unknown): value is PlaceholderColor {
  return typeof value === 'string' && value in placeholderColors;
}

/**
 * Colors a user can give a collection, in the order they're offered (around the color wheel, then
 * the neutral). Shown as the background of the collection's icon; the icon on top takes the
 * collection's `collectionIconColors` token.
 */
export const collectionColors = {
  crimson: palette.collection.crimson,
  red: palette.collection.red,
  orange: palette.collection.orange,
  yellow: palette.collection.yellow,
  lime: palette.collection.lime,
  green: palette.collection.green,
  teal: palette.collection.teal,
  aqua: palette.collection.aqua,
  sky: palette.collection.sky,
  blue: palette.collection.blue,
  navy: palette.collection.navy,
  purple: palette.collection.purple,
  violet: palette.collection.violet,
  fuchsia: palette.collection.fuchsia,
  rose: palette.collection.rose,
  pink: palette.collection.pink,
  graphite: palette.collection.graphite,
} as const;

export type CollectionColor = keyof typeof collectionColors;

export const COLLECTION_COLORS = Object.keys(collectionColors) as CollectionColor[];

/**
 * The token to draw on top of each collection color (its icon, a check mark…): white on the dark
 * colors, ink on the light ones, whichever contrasts more (≥ 3:1).
 */
export const collectionIconColors = {
  crimson: 'onPrimary',
  red: 'onPrimary',
  orange: 'onAccent',
  yellow: 'onAccent',
  lime: 'onAccent',
  green: 'onPrimary',
  teal: 'onPrimary',
  aqua: 'onAccent',
  sky: 'onAccent',
  blue: 'onPrimary',
  navy: 'onPrimary',
  purple: 'onPrimary',
  violet: 'onPrimary',
  fuchsia: 'onPrimary',
  rose: 'onPrimary',
  pink: 'onAccent',
  graphite: 'onPrimary',
} as const satisfies Record<CollectionColor, ColorToken>;

export const DEFAULT_COLLECTION_COLOR: CollectionColor = 'purple';

/**
 * Colors collections had before the current set, and the current color each became (the closest
 * in hue). Saved collections and older `.fav` exports still use them. Never remove an entry.
 */
const LEGACY_COLLECTION_COLORS: Readonly<Record<string, CollectionColor>> = {
  deepPurple: 'purple',
  plum: 'purple',
  magenta: 'fuchsia',
  rust: 'red',
  tangerine: 'orange',
  gold: 'yellow',
  olive: 'green',
  forest: 'green',
  lagoon: 'teal',
  ocean: 'blue',
  brown: 'graphite',
  slate: 'graphite',
};

const has = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);

export function isCollectionColor(value: unknown): value is CollectionColor {
  return typeof value === 'string' && has(collectionColors, value);
}

/**
 * A stored or imported color as a current one: current names as they are, older ones through
 * `LEGACY_COLLECTION_COLORS`. Null for anything else (the caller falls back to the default).
 */
export function toCollectionColor(value: unknown): CollectionColor | null {
  if (isCollectionColor(value)) return value;
  if (typeof value === 'string' && has(LEGACY_COLLECTION_COLORS, value)) {
    return LEGACY_COLLECTION_COLORS[value] ?? null;
  }
  return null;
}
