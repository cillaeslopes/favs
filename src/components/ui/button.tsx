import {
  Keyboard,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native'

import { colors, radius, spacing } from '@/theme'

import { Icon, type IconName } from './icon'
import { Text } from './text'

export type ButtonVariant = 'primary' | 'secondary'

export type ButtonProps = {
  label: string
  onPress: () => void
  /** `primary` for the main action of a screen, `secondary` for everything else. */
  variant?: ButtonVariant
  icon?: IconName
  disabled?: boolean
  /**
   * Hides the keyboard before `onPress`. Use on buttons that submit a form: forms keep the
   * keyboard open on taps (`keyboardShouldPersistTaps`) so buttons work on the first tap.
   */
  dismissesKeyboard?: boolean
  /** Defaults to `label`. */
  accessibilityLabel?: string
  accessibilityHint?: string
  style?: StyleProp<ViewStyle>
}

/** Pill-shaped button with an optional leading icon. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  dismissesKeyboard = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const contentColor = variant === 'primary' ? 'onPrimary' : 'primary'

  return (
    <Pressable
      onPress={() => {
        if (dismissesKeyboard) {
          Keyboard.dismiss()
        }
        onPress()
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && pressedStyles[variant],
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ?
        <Icon name={icon} color={contentColor} size={22} />
      : null}
      <Text color={contentColor}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.5,
  },
})

const pressedStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.primaryPressed,
  },
  secondary: {
    backgroundColor: colors.primarySubtle,
  },
})
