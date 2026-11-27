import { DefaultTheme, type Theme } from 'expo-router';

import { colors } from './colors';
import { FontFamily } from './typography';

const font = { fontFamily: FontFamily.display, fontWeight: 'normal' } as const;

/** Navigation (headers, tab bars, screen background) styled from the app theme. */
export const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
  fonts: { regular: font, medium: font, bold: font, heavy: font },
};
