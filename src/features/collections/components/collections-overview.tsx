import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  ActionBar,
  actionBarButtonStyle,
  Button,
  Fab,
  FAB_SIZE,
  SelectionToolbar,
  TabPage,
  Text,
} from '@/components/ui'
import { useLeaveSelectionOnBack, useSelection } from '@/hooks/use-selection'
import { colors, radius, spacing } from '@/theme'

import { useCollections } from '../hooks/use-collections'
import { groupCollections } from '../services/group-collections'
import type { Collection } from '../types'
import { CollectionRow } from './collection-row'
import { GroupPicker } from './group-picker'

export type CollectionsOverviewProps = {
  /** The page title (the tab's name). */
  title: string
  /** Links per collection id (links know their collections, so the screen counts them). */
  linkCounts: ReadonlyMap<string, number>
  onOpen: (collection: Collection) => void
  /** Starts creating a collection (the + button and the empty state). */
  onCreate: () => void
  /**
   * After collections are deleted, so what refers to them can let go (links know their
   * collections, so the screen wires this). If it fails, links keep ids of collections that no
   * longer exist, which everything that reads them ignores.
   */
  onDeleted?: (collectionIds: string[]) => Promise<void>
}

/**
 * The Collections page: every collection, grouped (one section per group A→Z, then the ones
 * without a group), each section as a card of rows, and a + button. "Select" or a long press
 * starts selection; the selected collections can then be moved to a group or deleted.
 * Group and collection names are user content: shown as-is.
 */
export function CollectionsOverview({
  title,
  linkCounts,
  onOpen,
  onCreate,
  onDeleted,
}: CollectionsOverviewProps) {
  const { t } = useTranslation(['collections', 'common'])
  const insets = useSafeAreaInsets()
  const { collections, groups, deleteCollections, moveToGroup } =
    useCollections()
  const selection = useSelection()
  const [groupPickerOpen, setGroupPickerOpen] = useState(false)
  const sections = groupCollections(collections, groups)
  useLeaveSelectionOnBack(selection)

  if (sections.length === 0) {
    return (
      <TabPage title={title}>
        <View style={styles.empty}>
          <Text color="textSecondary">{t('list.empty')}</Text>
          <Button icon="add" label={t('list.create')} onPress={onCreate} />
        </View>
      </TabPage>
    )
  }

  // A lone section of ungrouped collections needs no header.
  const showHeaders = sections.some(section => section.group)
  const allSelected = selection.count === collections.length

  function longPressRow(collection: Collection) {
    if (selection.active) {
      selection.toggle(collection.id)
    } else {
      selection.start(collection.id)
    }
  }

  /** The selected collections' group if they share one (undefined = none), else null. */
  function sharedGroupId(): string | undefined | null {
    const known = new Set(groups.map(group => group.id))
    const groupIds = new Set(
      collections
        .filter(collection => selection.isSelected(collection.id))
        .map(collection =>
          collection.groupId !== undefined && known.has(collection.groupId) ?
            collection.groupId
          : undefined
        )
    )
    return groupIds.size === 1 ? [...groupIds][0] : null
  }

  async function moveSelection(groupId: string | undefined) {
    const ids = [...selection.selected]
    try {
      await moveToGroup(ids, groupId)
      selection.clear()
    } catch {
      Alert.alert(t('actions.moveFailed', { count: ids.length }))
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
            await deleteCollections(ids)
          } catch {
            Alert.alert(t('delete.failed', { count }))
            return
          }
          selection.clear()
          try {
            await onDeleted?.(ids)
          } catch {
            // Stale ids on links are ignored everywhere (see `onDeleted`).
          }
        },
      },
    ])
  }

  const footer =
    selection.active ?
      <ActionBar>
        <Button
          variant="secondary"
          icon="drive_file_move"
          label={t('actions.moveToGroup')}
          disabled={selection.count === 0}
          onPress={() => setGroupPickerOpen(true)}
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
    : <Fab
        icon="create_new_folder"
        variant="primary"
        accessibilityLabel={t('list.create')}
        onPress={onCreate}
        style={[styles.fab, { right: spacing.xl + insets.right }]}
      />

  return (
    <TabPage
      title={title}
      footer={footer}
      bottomSpace={selection.active ? 0 : FAB_SIZE}
    >
      <View style={styles.list}>
        <SelectionToolbar
          summary={
            selection.active ?
              t('common:selection.selectedCount', { count: selection.count })
            : t('list.count', { count: collections.length })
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
                    selection.selectAll(
                      allSelected ? [] : collections.map(({ id }) => id)
                    ),
                },
                {
                  key: 'cancel',
                  label: t('common:actions.cancel'),
                  onPress: selection.clear,
                },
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

        <View style={styles.sections}>
          {sections.map(section => (
            <View key={section.key} style={styles.section}>
              {showHeaders ?
                // `body`, not `eyebrow`: the eyebrow's uppercase would restyle the user's group name.
                <Text color="textSecondary" accessibilityRole="header">
                  {section.group?.name ?? t('list.ungrouped')}
                </Text>
              : null}
              <View style={styles.card}>
                {section.collections.map((collection, index) => (
                  <View key={collection.id} style={index > 0 && styles.divider}>
                    <CollectionRow
                      collection={collection}
                      linkCount={linkCounts.get(collection.id) ?? 0}
                      onPress={onOpen}
                      selection={{
                        active: selection.active,
                        selected: selection.isSelected(collection.id),
                        onToggle: ({ id }) => selection.toggle(id),
                        onLongPress: longPressRow,
                      }}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      </View>

      {groupPickerOpen ?
        <GroupPicker
          visible
          selectedGroupId={sharedGroupId()}
          onClose={() => setGroupPickerOpen(false)}
          onSelect={moveSelection}
        />
      : null}
    </TabPage>
  )
}

const styles = StyleSheet.create({
  empty: {
    gap: spacing.lg,
    alignItems: 'flex-start',
  },
  list: {
    gap: spacing.md,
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
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
  },
})
