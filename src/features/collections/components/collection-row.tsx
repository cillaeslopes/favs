import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { spacing } from '@/theme';

import type { Collection } from '../types';
import { CollectionIcon } from './collection-icon';

export type CollectionRowProps = {
  collection: Collection;
  /** Links in this collection (links know their collections, so the screen counts them). */
  linkCount: number;
};

/** One collection in a list: icon, name, link count and a navigation chevron. */
export function CollectionRow({ collection, linkCount }: CollectionRowProps) {
  const { t } = useTranslation('home');
  // Plural form and number formatting follow the current language.
  const count = t('collections.linkCount', { count: linkCount });

  return (
    <View style={styles.row} accessible accessibilityLabel={`${collection.name}, ${count}`}>
      <CollectionIcon icon={collection.icon} color={collection.color} />
      <View style={styles.text}>
        <Text numberOfLines={1}>{collection.name}</Text>
        <Text variant="meta" color="textSecondary">
          {count}
        </Text>
      </View>
      <Icon name="chevron_right" color="textSecondary" size={24} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
});
