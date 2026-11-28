import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/theme';

import { Icon, type IconName } from './icon';

export const FAB_SIZE = 64;

/**
 * `accent`: yellow with a dark icon, the app's main action (adding a link).
 * `primary`: purple with a white icon, for other screens' actions, so they don't look the same.
 */
export type FabVariant = 'accent' | 'primary';

const variants = {
  accent: { background: colors.accent, icon: 'onAccent' },
  primary: { background: colors.primary, icon: 'onPrimary' },
} as const;

export type FabProps = {
  onPress: () => void;
  accessibilityLabel: string;
  icon?: IconName;
  variant?: FabVariant;
  /** Use for positioning (e.g. absolute bottom/right). */
  style?: StyleProp<ViewStyle>;
};

/** Floating action button: a circle with an icon, yellow by default. */
export function Fab({
  onPress,
  accessibilityLabel,
  icon = 'add',
  variant = 'accent',
  style,
}: FabProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: variants[variant].background },
        pressed && styles.pressed,
        style,
      ]}>
      <Icon name={icon} color={variants[variant].icon} size={32} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primaryPressed,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
