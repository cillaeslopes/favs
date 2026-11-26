// The only place allowed to import Text from react-native (see eslint.config.js).
// eslint-disable-next-line no-restricted-imports
import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { FontFamily } from '@/theme';

/** App-wide text: applies the default font family. Use instead of react-native's Text. */
export function Text({ style, ...props }: TextProps) {
  return <RNText style={[styles.base, style]} {...props} />;
}

const styles = StyleSheet.create({
  base: {
    fontFamily: FontFamily.regular,
  },
});
