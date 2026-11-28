import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import type { Collection } from '../types';
import { CollectionIcon } from './collection-icon';

const ICON_SIZE = 24;

export type CollectionChipProps = {
  collection: Pick<Collection, 'name' | 'icon' | 'color'>;
};

/** A collection's icon and name (user content, as-is) on a soft purple pill. */
export function CollectionChip({ collection }: CollectionChipProps) {
  return (
    <View style={styles.chip}>
      <CollectionIcon icon={collection.icon} color={collection.color} size={ICON_SIZE} />
      <Text variant="label" color="text" numberOfLines={1} style={styles.name}>
        {collection.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
  },
  name: {
    flexShrink: 1,
  },
});
