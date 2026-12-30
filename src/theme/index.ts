/**
 * App theme — the only place to change colors, fonts and spacing.
 *
 * - palette.ts     raw color values
 * - colors.ts      semantic color tokens (use these in components)
 * - typography.ts  font families, font files and type scale
 * - spacing.ts     spacing scale and corner radii
 * - navigation.ts  Expo Router / React Navigation theme derived from the above
 */
export { palette } from './palette'
export {
  COLLECTION_COLORS,
  collectionColors,
  collectionIconColors,
  colors,
  DEFAULT_COLLECTION_COLOR,
  isCollectionColor,
  toCollectionColor,
  DEFAULT_PLACEHOLDER_COLOR,
  isPlaceholderColor,
  placeholderColorFromSeed,
  randomPlaceholderColor,
  toPlaceholderColor,
  type CollectionColor,
  type ColorToken,
  type PlaceholderColor,
} from './colors'
export {
  FontFamily,
  fontAssets,
  typography,
  type TypographyVariant,
} from './typography'
export { spacing, radius } from './spacing'
export { navigationTheme } from './navigation'
