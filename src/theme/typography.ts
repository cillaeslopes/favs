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
