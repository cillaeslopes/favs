import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon, type IconName, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

/** Bottom bar container. Rendered by `<TabList asChild>`, which passes the triggers as children. */
export function AppTabBar({ children, style, ...props }: TabListProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      {...props}
      accessibilityRole="tablist"
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, spacing.md) },
        style,
      ]}
    >
      {children}
    </View>
  )
}

type TabButtonProps = Pick<
  TabTriggerSlotProps,
  'isFocused' | 'onPress' | 'onLongPress'
> & {
  icon: IconName
  label: string
}

/** One tab. Rendered by `<TabTrigger asChild>`, which passes `isFocused` and the press handlers. */
export function TabButton({
  icon,
  label,
  isFocused,
  onPress,
  onLongPress,
}: TabButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={styles.tab}
    >
      <View style={[styles.pill, isFocused && styles.pillActive]}>
        <Icon
          name={icon}
          color={isFocused ? 'primary' : 'textSecondary'}
          size={24}
        />
        <Text variant="label" color={isFocused ? 'primary' : 'textSecondary'}>
          {label}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.surface,
    elevation: 12,
    shadowColor: colors.primaryPressed,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
  },
  tab: {
    flex: 1,
    alignItems: 'center',
  },
  pill: {
    alignItems: 'center',
    gap: spacing.xs / 2,
    minWidth: 88,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
  },
  pillActive: {
    backgroundColor: colors.primarySubtle,
  },
})
