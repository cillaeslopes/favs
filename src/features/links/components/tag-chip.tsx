import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

export type TagChipProps = {
  tag: string;
  /** Shows a remove button. Pass its accessibility label too. */
  onRemove?: () => void;
  removeLabel?: string;
};

/** A tag (user content, as-is) on a soft yellow pill, optionally removable. */
export function TagChip({ tag, onRemove, removeLabel }: TagChipProps) {
  return (
    <View style={[styles.chip, onRemove && styles.removable]}>
      <Text variant="label" color="onAccent">
        {tag}
      </Text>
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={removeLabel}
          hitSlop={spacing.sm}
          style={({ pressed }) => pressed && styles.pressed}>
          <Icon name="close" color="onAccent" size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.full,
    backgroundColor: colors.accentSubtle,
  },
  removable: {
    paddingVertical: spacing.xs,
  },
  pressed: {
    opacity: 0.6,
  },
});
