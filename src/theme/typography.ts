import type { TextStyle } from 'react-native';
import materialSymbols from 'expo-symbols/androidWeights/regular';

/**
 * Font families used by the app.
 *
 * - Chilanka: titles, calls to action and collection names.
 * - Kedebideri: metadata, domains, counters and secondary information.
 *
 * Names match each font's PostScript name (and file name), so they keep working if fonts are
 * later embedded with the expo-font config plugin instead of loaded at runtime.
 */
export const FontFamily = {
  display: 'Chilanka-Regular',
  meta: 'Kedebideri-Regular',
} as const;

/**
 * Fonts loaded at startup by `useFonts` in the root layout, before the splash screen hides.
 * Includes the Material Symbols font that `expo-symbols` renders icons with on Android, so icons
 * don't appear empty while it loads.
 */
export const fontAssets = {
  [FontFamily.display]: require('../../assets/fonts/Chilanka-Regular.ttf'),
  [FontFamily.meta]: require('../../assets/fonts/Kedebideri-Regular.ttf'),
  [materialSymbols.name]: materialSymbols.font,
};

/**
 * Type scale. Both fonts have a single weight, so hierarchy comes from size, color and case —
 * don't use fontWeight (Android may fake or ignore it).
 *
 * Kedebideri has a much larger x-height than Chilanka (0.67 vs 0.49 em) and tall ascenders, so it
 * uses smaller sizes and line heights of at least 1.3x to avoid clipping.
 */
export const typography = {
  title: { fontFamily: FontFamily.display, fontSize: 34, lineHeight: 42 },
  subtitle: { fontFamily: FontFamily.display, fontSize: 24, lineHeight: 32 },
  body: { fontFamily: FontFamily.display, fontSize: 18, lineHeight: 24 },
  eyebrow: {
    fontFamily: FontFamily.meta,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.5,
    textTransform: 'uppercase', // casing is style, not content: translations stay sentence case
  },
  meta: { fontFamily: FontFamily.meta, fontSize: 12, lineHeight: 18 },
  label: { fontFamily: FontFamily.meta, fontSize: 11, lineHeight: 16 },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
