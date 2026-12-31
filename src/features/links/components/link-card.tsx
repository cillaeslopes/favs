import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Pressable, StyleSheet, View } from 'react-native'
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable'

import {
  Icon,
  ImageWithFallback,
  Menu,
  Text,
  type MenuAnchor,
  type MenuItem,
} from '@/components/ui'
import { CollectionPicker } from '@/features/collections'
import { colors, radius, spacing } from '@/theme'

import { useCopyLink } from '../hooks/use-copy-link'
import { useLinks } from '../hooks/use-links'
import { useOpenLink } from '../hooks/use-open-link'
import { getDomain } from '../services/get-domain'
import { placeholderColorOf } from '../services/placeholder-color'
import type { SavedLink } from '../types'
import {
  SWIPE_ACTION_THRESHOLD,
  SWIPE_START_DISTANCE,
  SwipeAction,
} from './swipe-action'
import { TagChip } from './tag-chip'

const MAX_TAGS = 3
const PREVIEW_SIZE = 88

export type LinkCardProps = {
  link: SavedLink
  /**
   * "Edit" in the actions menu, or swiping the card left. Navigation is up to the screen.
   * Without it the card is read-only (e.g. someone else's link): it opens and copies, nothing more.
   */
  onEdit?: (link: SavedLink) => void
  /** Optional multi-selection, for lists that support it. */
  selection?: LinkCardSelection
}

export type LinkCardSelection = {
  /** Selection mode: a tap toggles the card instead of opening the link. */
  active: boolean
  selected: boolean
  onToggle: (link: SavedLink) => void
  /** Long press, e.g. to start selecting with this card. */
  onLongPress: (link: SavedLink) => void
}

/**
 * Saved link card: preview, title (2 lines), domain, up to 3 tags, the date it was added and an
 * actions menu (edit, copy the link, add to a collection, delete). Title, tags and URL are user
 * content: shown as-is.
 * With `selection`, a long press starts selecting; while selecting, a checkbox takes the menu's
 * place and a tap toggles the card.
 *
 * Swipes, like Gmail's: right to delete (after confirming), left to edit. While swiping, the
 * action shows behind the card; it runs if released past `SWIPE_ACTION_THRESHOLD`. Off while
 * selecting. The menu has the same actions, for screen readers.
 */
export function LinkCard({ link, onEdit, selection }: LinkCardProps) {
  const { t } = useTranslation(['home', 'common'])
  const { deleteLink, setLinkCollections } = useLinks()
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false)
  const openLink = useOpenLink()
  const copyLink = useCopyLink()
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null)
  const domain = getDomain(link.url)
  // Date format follows the current language (e.g. "Nov 18, 2026", "18 de nov. de 2026").
  const added = t('linkCard.addedOn', {
    date: new Date(link.createdAt),
    formatParams: { date: { dateStyle: 'medium' } },
  })
  const tags = link.tags.slice(0, MAX_TAGS)
  const selecting = selection?.active ?? false
  const readOnly = onEdit === undefined
  const swipeable = useRef<SwipeableMethods>(null)
  const selected = selecting && (selection?.selected ?? false)

  async function saveCollections(collectionIds: string[]) {
    try {
      await setLinkCollections(link.id, collectionIds)
    } catch {
      Alert.alert(t('linkCard.collectionsFailed'))
    }
  }

  /** Asks before deleting. `onCancel` runs if the user keeps the link (e.g. to slide it back). */
  function confirmDelete(onCancel?: () => void) {
    Alert.alert(
      t('linkCard.delete.title'),
      t('linkCard.delete.message'),
      [
        {
          text: t('common:actions.cancel'),
          style: 'cancel',
          onPress: onCancel,
        },
        {
          text: t('linkCard.delete.confirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteLink(link.id)
            } catch {
              onCancel?.()
              Alert.alert(t('linkCard.delete.failed'))
            }
          },
        },
      ],
      // Dismissing the dialog (back button, tap outside) keeps the link too.
      { cancelable: true, onDismiss: onCancel }
    )
  }

  /** A swipe released past the threshold: right deletes, left edits. */
  function swiped(direction: SwipeDirection) {
    const slideBack = () => swipeable.current?.close()
    if (direction === SwipeDirection.RIGHT) {
      confirmDelete(slideBack)
    } else {
      onEdit?.(link)
      // Back from editing, the card is in its place.
      slideBack()
    }
  }

  const copyItem: MenuItem = {
    key: 'copy',
    label: t('linkCard.menu.copyLink'),
    icon: 'content_copy',
    onPress: () => copyLink(link),
  }

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      enabled={!selecting && !readOnly}
      leftThreshold={SWIPE_ACTION_THRESHOLD}
      rightThreshold={SWIPE_ACTION_THRESHOLD}
      // Don't take vertical scrolls that drift a little sideways.
      dragOffsetFromLeft={SWIPE_START_DISTANCE}
      dragOffsetFromRight={-SWIPE_START_DISTANCE}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpen={swiped}
      containerStyle={styles.swipeable}
      renderLeftActions={(_progress, translation) => (
        <SwipeAction
          side="start"
          icon="delete"
          label={t('linkCard.menu.delete')}
          tone="danger"
          translation={translation}
        />
      )}
      renderRightActions={(_progress, translation) => (
        <SwipeAction
          side="end"
          icon="edit"
          label={t('linkCard.menu.edit')}
          tone="primary"
          translation={translation}
        />
      )}
      testID={`swipeable-${link.id}`}
    >
      <Pressable
        onPress={() => (selecting ? selection?.onToggle(link) : openLink(link))}
        onLongPress={selection ? () => selection.onLongPress(link) : undefined}
        accessibilityRole={selecting ? 'checkbox' : 'link'}
        accessibilityState={selecting ? { checked: selected } : undefined}
        accessibilityLabel={`${link.title}, ${domain}, ${added}`}
        accessibilityHint={
          selecting ? undefined : (
            t(
              selection ?
                'common:link.openOrSelectHint'
              : 'common:link.openHint'
            )
          )
        }
        style={({ pressed }) => [
          styles.card,
          pressed && !selected && styles.pressed,
          selected && styles.selected,
        ]}
      >
        <ImageWithFallback
          source={link.imageUrl}
          placeholderColor={placeholderColorOf(link)}
          style={styles.preview}
          testID={`preview-${link.id}`}
        />

        <View style={styles.body}>
          <Text numberOfLines={2}>{link.title}</Text>
          <Text variant="meta" color="textSecondary" numberOfLines={1}>
            {domain}
          </Text>
          {tags.length > 0 ?
            <View style={styles.tags}>
              {tags.map(tag => (
                <TagChip key={tag} tag={tag} />
              ))}
            </View>
          : null}
          <Text variant="meta" color="textSecondary" style={styles.added}>
            {added}
          </Text>
        </View>

        {selecting ?
          <View style={styles.menu}>
            <Icon
              name={selected ? 'check_box' : 'check_box_outline_blank'}
              color={selected ? 'primary' : 'textSecondary'}
              size={22}
            />
          </View>
        : <Pressable
            // Anchor the menu where the user tapped (window coordinates, no async measuring).
            onPress={({ nativeEvent }) =>
              setMenuAnchor({
                x: nativeEvent.pageX ?? 0,
                y: nativeEvent.pageY ?? 0,
              })
            }
            accessibilityRole="button"
            accessibilityLabel={t('linkCard.moreActions', {
              title: link.title,
            })}
            hitSlop={spacing.sm}
            style={({ pressed }) => [
              styles.menu,
              pressed && styles.menuPressed,
            ]}
          >
            <Icon name="more_vert" color="textSecondary" size={22} />
          </Pressable>
        }

        <Menu
          visible={menuAnchor !== null}
          anchor={menuAnchor ?? { x: 0, y: 0 }}
          onClose={() => setMenuAnchor(null)}
          closeLabel={t('linkCard.menu.close')}
          items={
            readOnly ?
              [copyItem]
            : [
                {
                  key: 'edit',
                  label: t('linkCard.menu.edit'),
                  icon: 'edit',
                  onPress: () => onEdit(link),
                },
                copyItem,
                {
                  key: 'collection',
                  label: t('linkCard.menu.addToCollection'),
                  icon: 'create_new_folder',
                  onPress: () => setCollectionPickerOpen(true),
                },
                {
                  key: 'delete',
                  label: t('linkCard.menu.delete'),
                  icon: 'delete',
                  destructive: true,
                  onPress: () => confirmDelete(),
                },
              ]
          }
        />

        {collectionPickerOpen ?
          <CollectionPicker
            visible
            initialSelected={link.collectionIds ?? []}
            onClose={() => setCollectionPickerOpen(false)}
            onDone={saveCollections}
          />
        : null}
      </Pressable>
    </ReanimatedSwipeable>
  )
}

const styles = StyleSheet.create({
  swipeable: {
    borderRadius: radius.lg,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: radius.md,
  },
  body: {
    flex: 1,
    gap: spacing.xs,
  },
  added: {
    marginTop: spacing.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  menu: {
    padding: spacing.xs,
    borderRadius: radius.full,
  },
  menuPressed: {
    backgroundColor: colors.primarySubtle,
  },
})
