import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, BackHandler, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/ui';
import { CollectionPicker } from '@/features/collections';
import { useSelection } from '@/hooks/use-selection';
import { colors, spacing } from '@/theme';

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

  // While selecting, the Android back button leaves selection mode instead of the screen.
  useEffect(() => {
    if (!selection.active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      selection.clear();
      return true;
    });
    return () => subscription.remove();
  }, [selection]);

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
      <View style={styles.toolbar}>
        <Text variant="meta" color="textSecondary" accessibilityLiveRegion="polite">
          {selection.active
            ? t('selectedCount', { count: selection.count })
            : t('count', { count: sorted.length })}
        </Text>
        <View style={styles.toolbarActions}>
          {selection.active ? (
            <>
              <ToolbarAction
                label={allSelected ? t('selectNone') : t('selectAll')}
                onPress={() =>
                  allSelected
                    ? selection.selectAll([])
                    : selection.selectAll(sorted.map((l) => l.id))
                }
              />
              <ToolbarAction label={t('common:actions.cancel')} onPress={selection.clear} />
            </>
          ) : (
            <ToolbarAction label={t('select')} onPress={() => selection.start()} />
          )}
        </View>
      </View>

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
        <View style={[styles.actionBar, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Button
            variant="secondary"
            icon="create_new_folder"
            label={t('actions.addToCollection')}
            disabled={selection.count === 0}
            onPress={() => setCollectionPickerOpen(true)}
            style={styles.action}
          />
          <Button
            icon="delete"
            label={t('actions.delete')}
            disabled={selection.count === 0}
            onPress={confirmDelete}
            style={styles.action}
          />
        </View>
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

function ToolbarAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={spacing.md}
      style={({ pressed }) => pressed && styles.pressed}>
      <Text variant="meta" color="primary">
        {label}
      </Text>
    </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    minHeight: 48,
    paddingHorizontal: spacing.xl,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.6,
  },
  list: {
    paddingHorizontal: spacing.xl,
  },
  // Same gap as the cards on Home.
  separator: {
    height: spacing.md,
  },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  action: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
