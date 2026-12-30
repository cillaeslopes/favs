import { useRef, useState } from 'react'
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native'

import { colors, radius, spacing, typography } from '@/theme'

import { Icon } from './icon'
import { Text } from './text'

const CLEAR_SIZE = 20

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  /** Visible label above the input; also its accessibility label. */
  label: string
  /** Validation message shown below the input. Omit when the value is valid. */
  error?: string
  /** Shows a clear button while there's text (needs `clearLabel`). The input keeps focus. */
  onClear?: () => void
  /** Accessibility label of the clear button. */
  clearLabel?: string
}

/**
 * Labeled single-line input with an optional error message and clear button. Behavior is up to
 * the caller.
 */
export function TextField({
  label,
  error,
  onClear,
  clearLabel,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false)
  const input = useRef<TextInputInstance>(null)
  const showClear = onClear !== undefined && Boolean(props.value)

  function clear() {
    onClear?.()
    // Clearing is usually followed by typing a new value.
    input.current?.focus()
  }

  return (
    <View style={styles.container}>
      <Text variant="meta" color="textSecondary">
        {label}
      </Text>
      <View>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          placeholderTextColor={colors.textSecondary}
          cursorColor={colors.primary}
          selectionColor={colors.primarySubtle}
          onFocus={event => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={event => {
            setFocused(false)
            onBlur?.(event)
          }}
          style={[
            styles.input,
            showClear && styles.withClear,
            focused && styles.focused,
            error ? styles.invalid : null,
          ]}
          {...props}
        />
        {showClear ?
          <Pressable
            onPress={clear}
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            hitSlop={spacing.md}
            style={({ pressed }) => [
              styles.clear,
              pressed && styles.clearPressed,
            ]}
          >
            <Icon name="close" color="textSecondary" size={CLEAR_SIZE} />
          </Pressable>
        : null}
      </View>
      {error ?
        <Text variant="meta" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  input: {
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    // lineHeight is left out on purpose: on Android it misaligns single-line TextInput text.
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  withClear: {
    // Room for the clear button: its icon, padding and the gap before it.
    paddingRight: spacing.lg + CLEAR_SIZE + spacing.md,
  },
  clear: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  clearPressed: {
    opacity: 0.6,
  },
  focused: {
    borderColor: colors.primary,
  },
  invalid: {
    borderColor: colors.danger,
  },
})
