import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import type { Collection } from '../types';

export type CollectionRowProps = {
  collection: Collection;
};

/** One collection in a list: icon, name, link count and a navigation chevron. */
export function CollectionRow({ collection }: CollectionRowProps) {
  const { t } = useTranslation('home');
  // Plural form and number formatting follow the current language.
  const count = t('collections.linkCount', { count: collection.linkCount });

  return (
    <View style={styles.row} accessible accessibilityLabel={`${collection.name}, ${count}`}>
      <View style={styles.iconBox}>
        <Icon name={collection.icon} color="primary" size={22} />
      </View>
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
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySubtle,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
});
