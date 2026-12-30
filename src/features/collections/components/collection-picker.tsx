import { router } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Button, Icon, Sheet, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useCollections } from '../hooks/use-collections'
import { groupCollections } from '../services/group-collections'
import { CollectionIcon } from './collection-icon'

const LIST_MAX_HEIGHT = 360

export type CollectionPickerProps = {
  visible: boolean
  /** Collections checked when the picker opens. */
  initialSelected: readonly string[]
  onClose: () => void
  /** "Done": the checked collection ids. The picker closes itself first. */
  onDone: (collectionIds: string[]) => void
}

/**
 * Sheet to choose collections: a checklist of the existing ones, "New collection" and "Done".
 * Collections are listed like on the Collections page: under each group (A→Z), then the ones
 * without a group, each A→Z.
 * "New collection" opens the new-collection screen; once that collection is created, `onDone`
 * receives the checked collections plus the new one. Leaving that screen without creating
 * applies nothing.
 * Mount it when it opens (`{open && <CollectionPicker visible … />}`) so it starts from
 * `initialSelected` each time.
 */
export function CollectionPicker({
  visible,
  initialSelected,
  onClose,
  onDone,
}: CollectionPickerProps) {
  const { t } = useTranslation('collections')
  const { collections, groups, whenNextCreated } = useCollections()
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(initialSelected)
  )

  function toggle(id: string) {
    setSelected(current => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const sections = groupCollections(collections, groups)
  // A lone section of ungrouped collections needs no header.
  const showHeaders = sections.some(section => section.group)

  // Keep the list's order, not the order of the taps.
  const checkedIds = () =>
    sections.flatMap(section =>
      section.collections.filter(c => selected.has(c.id)).map(c => c.id)
    )

  function done() {
    onClose()
    onDone(checkedIds())
  }

  function createCollection() {
    // Creating a collection from here counts as "Done" with it checked too, once it exists.
    const checked = checkedIds()
    whenNextCreated(collection => onDone([...checked, collection.id]))
    // The picker sits over another screen: close it, then open the form on top.
    onClose()
    router.push('/new-collection')
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.title')}
      closeLabel={t('picker.close')}
    >
      {collections.length === 0 ?
        <Text color="textSecondary">{t('picker.empty')}</Text>
      : <ScrollView style={styles.list} contentContainerStyle={styles.sections}>
          {sections.map(section => (
            <View key={section.key}>
              {showHeaders ?
                // `body`, not `eyebrow`: the eyebrow's uppercase would restyle the user's group name.
                <Text color="textSecondary" accessibilityRole="header">
                  {section.group?.name ?? t('list.ungrouped')}
                </Text>
              : null}
              {section.collections.map(collection => {
                const checked = selected.has(collection.id)
                return (
                  <Pressable
                    key={collection.id}
                    onPress={() => toggle(collection.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    accessibilityLabel={collection.name}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.pressed,
                    ]}
                  >
                    <CollectionIcon
                      icon={collection.icon}
                      color={collection.color}
                      size={40}
                    />
                    <Text style={styles.name} numberOfLines={1}>
                      {collection.name}
                    </Text>
                    <Icon
                      name={checked ? 'check_box' : 'check_box_outline_blank'}
                      color={checked ? 'primary' : 'textSecondary'}
                    />
                  </Pressable>
                )
              })}
            </View>
          ))}
        </ScrollView>
      }

      <View style={styles.actions}>
        <Button
          variant="secondary"
          icon="add"
          label={t('picker.newCollection')}
          onPress={createCollection}
        />
        <Button label={t('picker.done')} onPress={done} />
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
  },
  sections: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  name: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
  },
})
