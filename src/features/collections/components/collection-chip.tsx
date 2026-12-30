import { Pressable, StyleSheet, View } from 'react-native'

import { Icon, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import type { Collection } from '../types'
import { CollectionIcon } from './collection-icon'

const ICON_SIZE = 24

export type CollectionChipProps = {
  collection: Pick<Collection, 'name' | 'icon' | 'color'>
  /** Shows a remove button. Pass its accessibility label too. */
  onRemove?: () => void
  removeLabel?: string
}

/** A collection's icon and name (user content, as-is) on a soft purple pill, optionally removable. */
export function CollectionChip({
  collection,
  onRemove,
  removeLabel,
}: CollectionChipProps) {
  return (
    <View style={[styles.chip, onRemove && styles.removable]}>
      <CollectionIcon
        icon={collection.icon}
        color={collection.color}
        size={ICON_SIZE}
      />
      <Text variant="label" color="text" numberOfLines={1} style={styles.name}>
        {collection.name}
      </Text>
      {onRemove ?
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={removeLabel}
          hitSlop={spacing.sm}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Icon name="close" color="text" size={14} />
        </Pressable>
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
  },
  removable: {
    paddingRight: spacing.sm,
  },
  name: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.6,
  },
})
