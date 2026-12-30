import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, FlatList, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  ActionBar,
  actionBarButtonStyle,
  Button,
  Fab,
  FAB_SIZE,
  SelectionToolbar,
  Text,
} from '@/components/ui'
import { CollectionPicker, useCollections } from '@/features/collections'
import { useLeaveSelectionOnBack, useSelection } from '@/hooks/use-selection'
import { spacing } from '@/theme'

import { useLinks } from '../hooks/use-links'
import { getRecentLinks } from '../services/get-recent-links'
import {
  filterByTags,
  hasTag,
  tagFilterOptions,
  tagKey,
  tagUsage,
} from '../services/tags'
import type { SavedLink } from '../types'
import { LinkCard } from './link-card'
import { TagFilter } from './tag-filter'

export type AllLinksProps = {
  /** "Edit" in a card's actions menu. Navigation is up to the screen. */
  onEdit: (link: SavedLink) => void
  /** Only the links in this collection, with a filter by their tags. */
  collectionId?: string
  /** Only the links in this group's collections, with a filter by their tags. */
  groupId?: string
  /** Only the links with this tag. */
  tag?: string
  /**
   * Shows an add-link button (the same as Home's) that calls this, e.g. to add a link to the
   * collection on screen. Hidden while selecting.
   */
  onAdd?: () => void
}

/**
 * Every saved link (or a collection's, a group's or a tag's), newest first, as the same cards as Home. "Select" or a
 * long press on a card starts selection; the selected links can then be deleted or added to a
 * collection.
 */
export function AllLinks({
  onEdit,
  collectionId,
  groupId,
  tag,
  onAdd,
}: AllLinksProps) {
  const { t } = useTranslation(['allLinks', 'common'])
  const insets = useSafeAreaInsets()
  const { links, deleteLinks, addToCollections } = useLinks()
  const { collections } = useCollections()
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false)
  const [chosenTags, setChosenTags] = useState<string[]>([])
  const selection = useSelection()

  const groupCollectionIds = new Set(
    collections
      .filter(collection => collection.groupId === groupId)
      .map(({ id }) => id)
  )
  const listed = links.filter(
    link =>
      (collectionId === undefined ||
        link.collectionIds?.includes(collectionId)) &&
      (groupId === undefined ||
        link.collectionIds?.some(id => groupCollectionIds.has(id))) &&
      (tag === undefined || hasTag(link, tag))
  )

  // A chosen tag may have left these links since (edited or deleted): it no longer filters.
  const usedKeys = new Set(tagUsage(listed).map(usage => tagKey(usage.tag)))
  const filterTags = chosenTags.filter(chosen => usedKeys.has(tagKey(chosen)))
  const filterOptions =
    collectionId !== undefined || groupId !== undefined ?
      tagFilterOptions(listed, filterTags)
    : []
  const sorted = getRecentLinks(filterByTags(listed, filterTags))

  useLeaveSelectionOnBack(selection)

  function toggleFilterTag(toggled: string) {
    const others = filterTags.filter(item => tagKey(item) !== tagKey(toggled))
    setChosenTags(
      others.length < filterTags.length ? others : [...filterTags, toggled]
    )
  }

  function longPressCard(link: SavedLink) {
    if (selection.active) {
      selection.toggle(link.id)
    } else {
      selection.start(link.id)
    }
  }

  async function addSelectionToCollections(collectionIds: string[]) {
    if (collectionIds.length === 0) {
      return
    }
    const ids = [...selection.selected]
    try {
      await addToCollections(ids, collectionIds)
      selection.clear()
    } catch {
      Alert.alert(t('actions.addToCollectionFailed', { count: ids.length }))
    }
  }

  function confirmDelete() {
    const ids = [...selection.selected]
    const count = ids.length
    Alert.alert(t('delete.title', { count }), t('delete.message', { count }), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('delete.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLinks(ids)
            selection.clear()
          } catch {
            Alert.alert(t('delete.failed', { count }))
          }
        },
      },
    ])
  }

  const addButton =
    onAdd && !selection.active ?
      <Fab
        icon="add_link"
        accessibilityLabel={t('actions.addLink')}
        onPress={onAdd}
        style={[
          styles.fab,
          {
            bottom: insets.bottom + spacing.xl,
            right: spacing.xl + insets.right,
          },
        ]}
      />
    : null

  if (listed.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.empty}>
          <Text color="textSecondary">
            {collectionId !== undefined ?
              t('emptyCollection')
            : groupId !== undefined ?
              t('emptyGroup')
            : tag !== undefined ?
              t('emptyTag')
            : t('empty')}
          </Text>
        </View>
        {addButton}
      </View>
    )
  }

  const allSelected = selection.count === sorted.length

  return (
    <View style={styles.screen}>
      <SelectionToolbar
        style={styles.toolbar}
        summary={
          selection.active ?
            t('common:selection.selectedCount', { count: selection.count })
          : t('count', { count: sorted.length })
        }
        actions={
          selection.active ?
            [
              {
                key: 'all',
                label:
                  allSelected ?
                    t('common:selection.selectNone')
                  : t('common:selection.selectAll'),
                onPress: () =>
                  selection.selectAll(allSelected ? [] : sorted.map(l => l.id)),
              },
              {
                key: 'cancel',
                label: t('common:actions.cancel'),
                onPress: selection.clear,
              },
            ]
          : [
              ...(filterTags.length > 0 ?
                [
                  {
                    key: 'clear-filter',
                    label: t('filter.clear'),
                    onPress: () => setChosenTags([]),
                  },
                ]
              : []),
              ...(sorted.length > 0 ?
                [
                  {
                    key: 'select',
                    label: t('common:selection.select'),
                    onPress: () => selection.start(),
                  },
                ]
              : []),
            ]
        }
      />

      {filterOptions.length > 0 ?
        <TagFilter
          options={filterOptions}
          onToggle={toggleFilterTag}
          // Changing the filter could hide links that are selected.
          disabled={selection.active}
        />
      : null}

      <FlatList
        data={sorted}
        keyExtractor={link => link.id}
        renderItem={({ item }) => (
          <LinkCard
            link={item}
            onEdit={onEdit}
            selection={{
              active: selection.active,
              selected: selection.isSelected(item.id),
              onToggle: link => selection.toggle(link.id),
              onLongPress: longPressCard,
            }}
          />
        )}
        extraData={selection.selected}
        ListEmptyComponent={
          <Text color="textSecondary">{t('filter.noMatches')}</Text>
        }
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[
          styles.list,
          {
            paddingBottom:
              (selection.active ? 0 : insets.bottom) +
              spacing.xl +
              // Room for the add button, so it never covers the last card.
              (addButton ? FAB_SIZE + spacing.xl : 0),
          },
        ]}
      />

      {selection.active ?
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
      : null}

      {addButton}

      {collectionPickerOpen ?
        <CollectionPicker
          visible
          initialSelected={[]}
          onClose={() => setCollectionPickerOpen(false)}
          onDone={addSelectionToCollections}
        />
      : null}
    </View>
  )
}

function Separator() {
  return <View style={styles.separator} />
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  empty: {
    padding: spacing.xl,
  },
  fab: {
    position: 'absolute',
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
})
