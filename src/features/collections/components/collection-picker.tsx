import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Icon, Sheet, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { useCollections } from '../hooks/use-collections';

const LIST_MAX_HEIGHT = 360;

export type CollectionPickerProps = {
  visible: boolean;
  /** Collections checked when the picker opens. */
  initialSelected: readonly string[];
  onClose: () => void;
  /** "Done": the checked collection ids. The picker closes itself first. */
  onDone: (collectionIds: string[]) => void;
};

/**
 * Sheet to choose collections: a checklist of the existing ones, "New collection" and "Done".
 * Mount it when it opens (`{open && <CollectionPicker visible … />}`) so it starts from
 * `initialSelected` each time.
 */
export function CollectionPicker({
  visible,
  initialSelected,
  onClose,
  onDone,
}: CollectionPickerProps) {
  const { t } = useTranslation(['collections', 'common']);
  const collections = useCollections();
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(initialSelected));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function done() {
    onClose();
    // Keep the list's order, not the order of the taps.
    onDone(collections.filter((c) => selected.has(c.id)).map((c) => c.id));
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('picker.title')}
      closeLabel={t('picker.close')}>
      {collections.length === 0 ? (
        <Text color="textSecondary">{t('picker.empty')}</Text>
      ) : (
        <ScrollView style={styles.list}>
          {collections.map((collection) => {
            const checked = selected.has(collection.id);
            return (
              <Pressable
                key={collection.id}
                onPress={() => toggle(collection.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={collection.name}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <View style={styles.iconBox}>
                  <Icon name={collection.icon} color="primary" size={22} />
                </View>
                <Text style={styles.name} numberOfLines={1}>
                  {collection.name}
                </Text>
                <Icon
                  name={checked ? 'check_box' : 'check_box_outline_blank'}
                  color={checked ? 'primary' : 'textSecondary'}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.actions}>
        <Button
          variant="secondary"
          icon="add"
          label={t('picker.newCollection')}
          onPress={() => Alert.alert(t('common:comingSoon.title'), t('picker.newComingSoon'))}
        />
        <Button label={t('picker.done')} onPress={done} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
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
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySubtle,
  },
  name: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
  },
});
