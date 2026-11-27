import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

import type { Collection } from '../types';
import { CollectionIcon } from './collection-icon';

/** Compact rows: about 60dp tall, still above the 48dp touch target. */
const ICON_SIZE = 36;

export type CollectionRowProps = {
  collection: Collection;
  /** Links in this collection (links know their collections, so the screen counts them). */
  linkCount: number;
  /** Opens the collection. */
  onPress: (collection: Collection) => void;
};

/** One collection in a list: icon, name, link count and a navigation chevron. */
export function CollectionRow({ collection, linkCount, onPress }: CollectionRowProps) {
  const { t } = useTranslation(['home', 'collections']);
  // Plural form and number formatting follow the current language.
  const count = t('collections.linkCount', { count: linkCount });

  return (
    <Pressable
      onPress={() => onPress(collection)}
      accessibilityRole="button"
      accessibilityLabel={`${collection.name}, ${count}`}
      accessibilityHint={t('collections:row.hint')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <CollectionIcon icon={collection.icon} color={collection.color} size={ICON_SIZE} />
      <View style={styles.text}>
        <Text numberOfLines={1}>{collection.name}</Text>
        <Text variant="meta" color="textSecondary">
          {count}
        </Text>
      </View>
      <Icon name="chevron_right" color="textSecondary" size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
});
