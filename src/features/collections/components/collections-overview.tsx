import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { useCollections } from '../hooks/use-collections';
import { groupCollections } from '../services/group-collections';
import type { Collection } from '../types';
import { CollectionRow } from './collection-row';

export type CollectionsOverviewProps = {
  /** Links per collection id (links know their collections, so the screen counts them). */
  linkCounts: ReadonlyMap<string, number>;
  onOpen: (collection: Collection) => void;
  /** Starts creating a collection (shown in the empty state). */
  onCreate: () => void;
};

/**
 * Every collection, grouped: one section per group (A→Z), then the ones without a group, each
 * section as a card of rows. Group and collection names are user content: shown as-is.
 */
export function CollectionsOverview({ linkCounts, onOpen, onCreate }: CollectionsOverviewProps) {
  const { t } = useTranslation('collections');
  const { collections, groups } = useCollections();
  const sections = groupCollections(collections, groups);

  if (sections.length === 0) {
    return (
      <View style={styles.empty}>
        <Text color="textSecondary">{t('list.empty')}</Text>
        <Button icon="add" label={t('list.create')} onPress={onCreate} />
      </View>
    );
  }

  // A lone section of ungrouped collections needs no header.
  const showHeaders = sections.some((section) => section.group);

  return (
    <View style={styles.sections}>
      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          {showHeaders ? (
            // `body`, not `eyebrow`: the eyebrow's uppercase would restyle the user's group name.
            <Text color="textSecondary" accessibilityRole="header">
              {section.group?.name ?? t('list.ungrouped')}
            </Text>
          ) : null}
          <View style={styles.card}>
            {section.collections.map((collection, index) => (
              <View key={collection.id} style={index > 0 && styles.divider}>
                <CollectionRow
                  collection={collection}
                  linkCount={linkCounts.get(collection.id) ?? 0}
                  onPress={onOpen}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    gap: spacing.lg,
    alignItems: 'flex-start',
  },
  sections: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
