import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import {
  collectionColors,
  collectionIconColors,
  FontFamily,
  radius,
  type CollectionColor,
  type ColorToken,
} from '@/theme'

import { getIconGlyph, type CollectionIconName } from '../icons'

export type CollectionIconProps = {
  icon: CollectionIconName
  color: CollectionColor
  /** Side of the square, in dp. */
  size?: number
}

/**
 * A collection's icon: Lucide symbol on a rounded square in the collection's color, white or ink
 * (whichever contrasts with that color).
 */
export function CollectionIcon({
  icon,
  color,
  size = 44,
}: CollectionIconProps) {
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, backgroundColor: collectionColors[color] },
      ]}
    >
      <CollectionGlyph
        icon={icon}
        size={Math.round(size / 2)}
        color={collectionIconColors[color]}
      />
    </View>
  )
}

export type CollectionGlyphProps = {
  icon: CollectionIconName
  size: number
  color: ColorToken
}

/**
 * Just the Lucide symbol of a collection icon, without the colored square: a character of
 * Lucide's icon font, `size` dp square. Decorative.
 */
export function CollectionGlyph({ icon, size, color }: CollectionGlyphProps) {
  return (
    <Text
      color={color}
      accessible={false}
      importantForAccessibility="no"
      style={[
        styles.glyph,
        { fontSize: size, lineHeight: size, width: size, height: size },
      ]}
    >
      {getIconGlyph(icon)}
    </Text>
  )
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontFamily: FontFamily.icons,
    textAlign: 'center',
    // Android adds space above and below text by default: it would push the icon off-center.
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
})
