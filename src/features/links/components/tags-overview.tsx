import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import {
  ActionBar,
  actionBarButtonStyle,
  Button,
  Icon,
  SearchField,
  SelectionToolbar,
  TabPage,
  Text,
} from '@/components/ui'
import { useLeaveSelectionOnBack, useSelection } from '@/hooks/use-selection'
import { colors, radius, spacing } from '@/theme'

import { useLinks } from '../hooks/use-links'
import { matchTags, normalizeTag, tagUsage } from '../services/tags'

export type TagsOverviewProps = {
  /** The page title (the tab's name). */
  title: string
  /** Opens a tag's links. Navigation is up to the screen. */
  onOpen: (tag: string) => void
}

/**
 * The Tags page: every tag in use, most used first, with how many links have it, and a search
 * that narrows the list (case and accents ignored). "Select" or a long press starts selection;
 * deleting the selected tags removes them from every link. Tags are user content: shown as-is.
 */
export function TagsOverview({ title, onOpen }: TagsOverviewProps) {
  const { t } = useTranslation(['tags', 'common'])
  const { links, deleteTags } = useLinks()
  const [query, setQuery] = useState('')
  const selection = useSelection()
  const usage = tagUsage(links)
  const matches = matchTags(query, usage)
  useLeaveSelectionOnBack(selection)

  if (usage.length === 0) {
    return (
      <TabPage title={title}>
        <Text color="textSecondary">{t('empty')}</Text>
      </TabPage>
    )
  }

  // "Select all" works on what the search shows.
  const allSelected =
    matches.length > 0 && matches.every(({ tag }) => selection.isSelected(tag))

  function longPressRow(tag: string) {
    if (selection.active) {
      selection.toggle(tag)
    } else {
      selection.start(tag)
    }
  }

  function confirmDelete() {
    const tags = [...selection.selected]
    const count = tags.length
    Alert.alert(t('delete.title', { count }), t('delete.message', { count }), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('delete.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTags(tags)
            selection.clear()
          } catch {
            Alert.alert(t('delete.failed', { count }))
          }
        },
      },
    ])
  }

  const footer =
    selection.active ?
      <ActionBar>
        <Button
          icon="delete"
          label={t('actions.delete')}
          disabled={selection.count === 0}
          onPress={confirmDelete}
          style={actionBarButtonStyle}
        />
      </ActionBar>
    : undefined

  return (
    <TabPage title={title} footer={footer}>
      <View style={styles.container}>
        <SearchField
          placeholder={t('search.placeholder')}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.list}>
          <SelectionToolbar
            summary={
              selection.active ?
                t('common:selection.selectedCount', { count: selection.count })
              : t('count', { count: matches.length })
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
                        allSelected ? [] : matches.map(({ tag }) => tag)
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
          {matches.length === 0 ?
            <Text color="textSecondary" accessibilityLiveRegion="polite">
              {t('search.noMatches', { query: normalizeTag(query) ?? query })}
            </Text>
          : <View style={styles.card}>
              {matches.map(({ tag, count }, index) => (
                <TagRow
                  key={tag}
                  tag={tag}
                  countLabel={t('linkCount', { count })}
                  divider={index > 0}
                  selecting={selection.active}
                  selected={selection.isSelected(tag)}
                  onPress={() =>
                    selection.active ? selection.toggle(tag) : onOpen(tag)
                  }
                  onLongPress={() => longPressRow(tag)}
                />
              ))}
            </View>
          }
        </View>
      </View>
    </TabPage>
  )
}

type TagRowProps = {
  tag: string
  countLabel: string
  divider: boolean
  selecting: boolean
  selected: boolean
  onPress: () => void
  onLongPress: () => void
}

/** One tag: icon, name, link count, and a chevron (or, while selecting, a checkbox). */
function TagRow({
  tag,
  countLabel,
  divider,
  selecting,
  selected,
  onPress,
  onLongPress,
}: TagRowProps) {
  const { t } = useTranslation('tags')
  const checked = selecting && selected

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked } : undefined}
      accessibilityLabel={`${tag}, ${countLabel}`}
      accessibilityHint={selecting ? undefined : t('row.openOrSelectHint')}
      style={({ pressed }) => [
        styles.row,
        divider && styles.divider,
        pressed && !checked && styles.pressed,
        checked && styles.selected,
      ]}
    >
      <View style={styles.iconBox}>
        <Icon name="sell" color="onAccent" size={18} />
      </View>
      <View style={styles.text}>
        <Text numberOfLines={1}>{tag}</Text>
        <Text variant="meta" color="textSecondary">
          {countLabel}
        </Text>
      </View>
      {selecting ?
        <Icon
          name={checked ? 'check_box' : 'check_box_outline_blank'}
          color={checked ? 'primary' : 'textSecondary'}
          size={22}
        />
      : <Icon name="chevron_right" color="textSecondary" size={24} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  // Same proportions as the compact collection rows.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  selected: {
    backgroundColor: colors.primarySubtle,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSubtle,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
})
