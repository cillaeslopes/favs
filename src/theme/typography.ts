import type { TextStyle } from 'react-native';

/**
 * Font families used by the app.
 *
 * Names match the font's PostScript name (and file name), so they keep working if fonts are
 * later embedded with the expo-font config plugin instead of loaded at runtime.
 */
export const FontFamily = {
  regular: 'Chilanka-Regular',
} as const;

/** Font files loaded at startup by `useFonts` in the root layout. */
export const fontAssets = {
  [FontFamily.regular]: require('../../assets/fonts/Chilanka-Regular.ttf'),
};

/**
 * Type scale. Chilanka has a single weight, so hierarchy comes from size only —
 * don't use fontWeight (Android may fake or ignore it).
 */
export const typography = {
  title: { fontFamily: FontFamily.regular, fontSize: 32, lineHeight: 40 },
  subtitle: { fontFamily: FontFamily.regular, fontSize: 22, lineHeight: 30 },
  body: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 24 },
  caption: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
