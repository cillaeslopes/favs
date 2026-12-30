import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'

import { colors, radius, spacing, typography } from '@/theme'

import { Icon } from './icon'

export type SearchFieldProps = Omit<TextInputProps, 'style'> & {
  placeholder: string
  /** Shows a clear button while there's text (needs `clearLabel`). */
  onClear?: () => void
  /** Accessibility label of the clear button. */
  clearLabel?: string
}

/** Rounded search input with a leading search icon. Behavior is up to the caller. */
export function SearchField({
  placeholder,
  onClear,
  clearLabel,
  ...props
}: SearchFieldProps) {
  const showClear = onClear !== undefined && Boolean(props.value)

  return (
    <View style={styles.container}>
      <Icon name="search" color="textSecondary" size={22} />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={styles.input}
        {...props}
      />
      {showClear ?
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={spacing.md}
          style={({ pressed }) => [
            styles.clear,
            pressed && styles.clearPressed,
          ]}
        >
          <Icon name="close" color="textSecondary" size={20} />
        </Pressable>
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    // lineHeight is left out on purpose: on Android it misaligns single-line TextInput text.
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  clear: {
    padding: spacing.xs,
    borderRadius: radius.full,
  },
  clearPressed: {
    backgroundColor: colors.primarySubtle,
  },
})
