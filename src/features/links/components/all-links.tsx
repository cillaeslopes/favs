import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionBar, actionBarButtonStyle, Button, SelectionToolbar, Text } from '@/components/ui';
import { CollectionPicker } from '@/features/collections';
import { useLeaveSelectionOnBack, useSelection } from '@/hooks/use-selection';
import { spacing } from '@/theme';

import { useLinks } from '../hooks/use-links';
import { getRecentLinks } from '../services/get-recent-links';
import { hasTag } from '../services/tags';
import type { SavedLink } from '../types';
import { LinkCard } from './link-card';

export type AllLinksProps = {
  /** "Edit" in a card's actions menu. Navigation is up to the screen. */
  onEdit: (link: SavedLink) => void;
  /** Only the links in this collection. */
  collectionId?: string;
  /** Only the links with this tag. */
  tag?: string;
};

/**
 * Every saved link (or a collection's), newest first, as the same cards as Home. "Select" or a
 * long press on a card starts selection; the selected links can then be deleted or added to a
 * collection.
 */
export function AllLinks({ onEdit, collectionId, tag }: AllLinksProps) {
  const { t } = useTranslation(['allLinks', 'common']);
  const insets = useSafeAreaInsets();
  const { links, deleteLinks, addToCollections } = useLinks();
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false);
  const selection = useSelection();
  const sorted = getRecentLinks(
    links.filter(
      (link) =>
        (collectionId === undefined || link.collectionIds?.includes(collectionId)) &&
        (tag === undefined || hasTag(link, tag)),
    ),
  );

  useLeaveSelectionOnBack(selection);

  function longPressCard(link: SavedLink) {
    if (selection.active) selection.toggle(link.id);
    else selection.start(link.id);
  }

  async function addSelectionToCollections(collectionIds: string[]) {
    if (collectionIds.length === 0) return;
    const ids = [...selection.selected];
    try {
      await addToCollections(ids, collectionIds);
      selection.clear();
    } catch {
      Alert.alert(t('actions.addToCollectionFailed', { count: ids.length }));
    }
  }

  function confirmDelete() {
    const ids = [...selection.selected];
    const count = ids.length;
    Alert.alert(t('delete.title', { count }), t('delete.message', { count }), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('delete.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLinks(ids);
            selection.clear();
          } catch {
            Alert.alert(t('delete.failed', { count }));
          }
        },
      },
    ]);
  }

  if (sorted.length === 0) {
    return (
      <View style={styles.empty}>
        <Text color="textSecondary">
          {collectionId !== undefined
            ? t('emptyCollection')
            : tag !== undefined
              ? t('emptyTag')
              : t('empty')}
        </Text>
      </View>
    );
  }

  const allSelected = selection.count === sorted.length;

  return (
    <View style={styles.screen}>
      <SelectionToolbar
        style={styles.toolbar}
        summary={
          selection.active
            ? t('common:selection.selectedCount', { count: selection.count })
            : t('count', { count: sorted.length })
        }
        actions={
          selection.active
            ? [
                {
                  key: 'all',
                  label: allSelected
                    ? t('common:selection.selectNone')
                    : t('common:selection.selectAll'),
                  onPress: () => selection.selectAll(allSelected ? [] : sorted.map((l) => l.id)),
                },
                { key: 'cancel', label: t('common:actions.cancel'), onPress: selection.clear },
              ]
            : [
                {
                  key: 'select',
                  label: t('common:selection.select'),
                  onPress: () => selection.start(),
                },
              ]
        }
      />

      <FlatList
        data={sorted}
        keyExtractor={(link) => link.id}
        renderItem={({ item }) => (
          <LinkCard
            link={item}
            onEdit={onEdit}
            selection={{
              active: selection.active,
              selected: selection.isSelected(item.id),
              onToggle: (link) => selection.toggle(link.id),
              onLongPress: longPressCard,
            }}
          />
        )}
        extraData={selection.selected}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: (selection.active ? 0 : insets.bottom) + spacing.xl },
        ]}
      />

      {selection.active ? (
        <ActionBar style={{ paddingBottom: insets.bottom + spacing.lg }}>
          <Button
            variant="secondary"
            icon="create_new_folder"
            label={t('actions.addToCollection')}
            disabled={selection.count === 0}
            onPress={() => setCollectionPickerOpen(true)}
            style={actionBarButtonStyle}
          />
          <Button
            icon="delete"
            label={t('actions.delete')}
            disabled={selection.count === 0}
            onPress={confirmDelete}
            style={actionBarButtonStyle}
          />
        </ActionBar>
      ) : null}

      {collectionPickerOpen ? (
        <CollectionPicker
          visible
          initialSelected={[]}
          onClose={() => setCollectionPickerOpen(false)}
          onDone={addSelectionToCollections}
        />
      ) : null}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  empty: {
    padding: spacing.xl,
  },
  toolbar: {
    paddingHorizontal: spacing.xl,
  },
  list: {
    paddingHorizontal: spacing.xl,
  },
  // Same gap as the cards on Home.
  separator: {
    height: spacing.md,
  },
});
