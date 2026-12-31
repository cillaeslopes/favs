import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native'

import { colors, radius, spacing } from '@/theme'

import { Icon, type IconName } from './icon'

export type HeaderButtonProps = {
  icon: IconName
  /** Required: the button shows only an icon. */
  accessibilityLabel: string
  onPress: (event: GestureResponderEvent) => void
}

/** Icon button for a navigation header (e.g. `headerRight`), with a 48dp touch target. */
export function HeaderButton({
  icon,
  accessibilityLabel,
  onPress,
}: HeaderButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={spacing.xs}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} color="primary" />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  pressed: {
    backgroundColor: colors.primarySubtle,
  },
})
