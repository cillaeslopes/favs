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
 * Colors a user can give a collection. Shown as the background of the collection's icon, which is
 * drawn in `onPrimary` (white) on top.
 */
export const collectionColors = {
  // In the order they're offered: roughly by hue, then neutrals.
  purple: palette.purple,
  deepPurple: palette.deepPurple,
  plum: palette.plum,
  magenta: palette.magenta,
  pink: palette.pink,
  crimson: palette.crimson,
  red: palette.red,
  rust: palette.rust,
  tangerine: palette.tangerine,
  gold: palette.gold,
  olive: palette.olive,
  green: palette.green,
  forest: palette.forest,
  teal: palette.teal,
  lagoon: palette.lagoon,
  ocean: palette.ocean,
  blue: palette.blue,
  navy: palette.navy,
  brown: palette.brown,
  slate: palette.slate,
  graphite: palette.graphite,
} as const;

export type CollectionColor = keyof typeof collectionColors;

export const COLLECTION_COLORS = Object.keys(collectionColors) as CollectionColor[];

export function isCollectionColor(value: unknown): value is CollectionColor {
  return typeof value === 'string' && value in collectionColors;
}
