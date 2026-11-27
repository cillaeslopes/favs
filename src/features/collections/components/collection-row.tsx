import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

import type { Collection } from '../types';
import { CollectionIcon } from './collection-icon';

/** Compact rows: about 60dp tall, still above the 48dp touch target. */
const ICON_SIZE = 36;

export type CollectionRowSelection = {
  /** Selection mode: a tap toggles the row instead of opening the collection. */
  active: boolean;
  selected: boolean;
  onToggle: (collection: Collection) => void;
  /** Long press, e.g. to start selecting with this row. */
  onLongPress: (collection: Collection) => void;
};

export type CollectionRowProps = {
  collection: Collection;
  /** Links in this collection (links know their collections, so the screen counts them). */
  linkCount: number;
  /** Opens the collection. */
  onPress: (collection: Collection) => void;
  /** Optional multi-selection, for lists that support it. */
  selection?: CollectionRowSelection;
};

/**
 * One collection in a list: icon, name, link count and a navigation chevron. With `selection`,
 * a long press starts selecting; while selecting, a checkbox takes the chevron's place and a tap
 * toggles the row.
 */
export function CollectionRow({ collection, linkCount, onPress, selection }: CollectionRowProps) {
  const { t } = useTranslation(['home', 'collections']);
  // Plural form and number formatting follow the current language.
  const count = t('collections.linkCount', { count: linkCount });
  const selecting = selection?.active ?? false;
  const selected = selecting && (selection?.selected ?? false);

  return (
    <Pressable
      onPress={() => (selecting ? selection?.onToggle(collection) : onPress(collection))}
      onLongPress={selection ? () => selection.onLongPress(collection) : undefined}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={`${collection.name}, ${count}`}
      accessibilityHint={
        selecting
          ? undefined
          : t(selection ? 'collections:row.openOrSelectHint' : 'collections:row.hint')
      }
      style={({ pressed }) => [
        styles.row,
        pressed && !selected && styles.pressed,
        selected && styles.selected,
      ]}>
      <CollectionIcon icon={collection.icon} color={collection.color} size={ICON_SIZE} />
      <View style={styles.text}>
        <Text numberOfLines={1}>{collection.name}</Text>
        <Text variant="meta" color="textSecondary">
          {count}
        </Text>
      </View>
      {selecting ? (
        <Icon
          name={selected ? 'check_box' : 'check_box_outline_blank'}
          color={selected ? 'primary' : 'textSecondary'}
          size={22}
        />
      ) : (
        <Icon name="chevron_right" color="textSecondary" size={24} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  selected: {
    backgroundColor: colors.primarySubtle,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
});
