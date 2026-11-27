import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/theme';

import { Icon, type IconName } from './icon';

export const FAB_SIZE = 64;

export type FabProps = {
  onPress: () => void;
  accessibilityLabel: string;
  icon?: IconName;
  /** Use for positioning (e.g. absolute bottom/right). */
  style?: StyleProp<ViewStyle>;
};

/** Floating action button: yellow circle with an icon. */
export function Fab({ onPress, accessibilityLabel, icon = 'add', style }: FabProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed, style]}>
      <Icon name={icon} color="onAccent" size={32} />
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
    backgroundColor: colors.accent,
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
