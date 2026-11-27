import { Pressable, StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { Text } from './text';

export type SectionHeaderProps = {
  title: string;
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
};

/** Section title with an optional trailing text action (e.g. "See all"). */
export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text variant="subtitle" accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          hitSlop={spacing.md}
          style={({ pressed }) => pressed && styles.pressed}>
          <Text variant="meta" color="primary">
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  pressed: {
    opacity: 0.6,
  },
});
