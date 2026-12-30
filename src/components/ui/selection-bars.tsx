import type { ReactNode } from 'react'
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'

import { colors, spacing } from '@/theme'

import { Text } from './text'

export type ToolbarAction = {
  key: string
  label: string
  onPress: () => void
}

export type SelectionToolbarProps = {
  /** E.g. "12 links" or, while selecting, "3 selected". Announced when it changes. */
  summary: string
  /** Text buttons on the right, e.g. "Select", or "Select all" and "Cancel". */
  actions: readonly ToolbarAction[]
  style?: StyleProp<ViewStyle>
}

/** A list's toolbar: a summary on the left and text actions on the right. */
export function SelectionToolbar({
  summary,
  actions,
  style,
}: SelectionToolbarProps) {
  return (
    <View style={[styles.toolbar, style]}>
      <Text
        variant="meta"
        color="textSecondary"
        accessibilityLiveRegion="polite"
      >
        {summary}
      </Text>
      <View style={styles.toolbarActions}>
        {actions.map(action => (
          <Pressable
            key={action.key}
            onPress={action.onPress}
            accessibilityRole="button"
            hitSlop={spacing.md}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text variant="meta" color="primary">
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

export type ActionBarProps = {
  /** The buttons; each one shares the width equally. */
  children: ReactNode
  /** E.g. bottom padding for the safe area. */
  style?: StyleProp<ViewStyle>
}

/** Bar at the bottom of a screen with the actions for the selected items. */
export function ActionBar({ children, style }: ActionBarProps) {
  return <View style={[styles.actionBar, style]}>{children}</View>
}

/** Style for each button in an `ActionBar`. */
export const actionBarButtonStyle: ViewStyle = {
  flex: 1,
  paddingHorizontal: spacing.md,
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    minHeight: 48,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.6,
  },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
})
