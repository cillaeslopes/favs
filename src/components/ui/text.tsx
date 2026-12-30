// The only place allowed to import Text from react-native (see eslint.config.js).
// eslint-disable-next-line no-restricted-imports
import { Text as RNText, type TextProps as RNTextProps } from 'react-native'

import {
  colors,
  typography,
  type ColorToken,
  type TypographyVariant,
} from '@/theme'

export type TextProps = RNTextProps & {
  /** Type scale entry from the theme. Default: `body`. */
  variant?: TypographyVariant
  /** Semantic color token from the theme. Default: `text`. */
  color?: ColorToken
}

/** App-wide text: applies the theme font, size and color. Use instead of react-native's Text. */
export function Text({
  variant = 'body',
  color = 'text',
  style,
  ...props
}: TextProps) {
  return (
    <RNText
      style={[typography[variant], { color: colors[color] }, style]}
      {...props}
    />
  )
}
