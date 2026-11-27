import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, Text, TextField } from '@/components/ui';
import { COLLECTION_COLORS, collectionColors, colors, radius, spacing } from '@/theme';

import { useCollectionForm } from '../hooks/use-collection-form';
import { COLLECTION_ICONS } from '../icons';
import type { Collection } from '../types';
import { CollectionIcon } from './collection-icon';
import { GroupPicker } from './group-picker';

const NAME_MAX_LENGTH = 40;
const OPTION_SIZE = 48;

export type CollectionFormProps = {
  /** Editing: the collection to change. Without it, the form creates one. */
  collection?: Collection;
  onSaved: (collection: Collection) => void;
  /** Height of anything above the form (e.g. the navigation header), for keyboard avoidance. */
  keyboardVerticalOffset?: number;
};

/** Form to create or edit a collection: name, icon, color and an optional group. */
export function CollectionForm({
  collection,
  onSaved,
  keyboardVerticalOffset = 0,
}: CollectionFormProps) {
  const { t } = useTranslation('collections');
  const insets = useSafeAreaInsets();
  const form = useCollectionForm({ collection, onSaved });
  const [groupPickerOpen, setGroupPickerOpen] = useState(false);

  return (
    // Android is edge-to-edge: the window doesn't resize for the keyboard, so pad the view instead.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={styles.flex}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.preview} accessible={false}>
          <CollectionIcon icon={form.icon} color={form.color} size={72} />
          <Text variant="subtitle" numberOfLines={2} style={styles.previewName}>
            {form.name.trim() || t('form.previewName')}
          </Text>
        </View>

        <TextField
          label={t('form.nameLabel')}
          placeholder={t('form.namePlaceholder')}
          value={form.name}
          onChangeText={form.changeName}
          error={
            form.nameMissing
              ? form.editing
                ? t('form.edit.nameMissing')
                : t('form.nameMissing')
              : form.nameTaken
                ? t('form.nameTaken', { name: form.name.trim() })
                : undefined
          }
          maxLength={NAME_MAX_LENGTH}
          returnKeyType="done"
          // Creating starts with the name; editing usually changes something else.
          autoFocus={!form.editing}
        />

        <View style={styles.group}>
          <Text variant="meta" color="textSecondary">
            {t('form.iconLabel')}
          </Text>
          <View style={styles.options} accessibilityRole="radiogroup">
            {COLLECTION_ICONS.map((icon) => {
              const checked = icon === form.icon;
              return (
                <Pressable
                  key={icon}
                  onPress={() => form.chooseIcon(icon)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  accessibilityLabel={t(`icons.${icon}`)}
                  style={[styles.option, styles.iconOption, checked && styles.iconChecked]}>
                  <Icon name={icon} color={checked ? 'primary' : 'textSecondary'} />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.group}>
          <Text variant="meta" color="textSecondary">
            {t('form.colorLabel')}
          </Text>
          <View style={styles.options} accessibilityRole="radiogroup">
            {COLLECTION_COLORS.map((color) => {
              const checked = color === form.color;
              return (
                <Pressable
                  key={color}
                  onPress={() => form.chooseColor(color)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  accessibilityLabel={t(`colors.${color}`)}
                  style={[
                    styles.option,
                    styles.swatch,
                    { backgroundColor: collectionColors[color] },
                    checked && styles.swatchChecked,
                  ]}>
                  {checked ? <Icon name="check" color="onPrimary" /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.group}>
          <Button
            variant="secondary"
            icon="folder_copy"
            label={t('form.addToGroup')}
            onPress={() => setGroupPickerOpen(true)}
          />
          {form.groupName ? (
            <Text variant="meta" color="textSecondary">
              {t('form.inGroup', { name: form.groupName })}
            </Text>
          ) : null}
        </View>

        <View style={styles.group}>
          {form.saveFailed ? (
            <Text variant="meta" color="danger" accessibilityLiveRegion="polite">
              {form.editing ? t('form.edit.saveFailed') : t('form.saveFailed')}
            </Text>
          ) : null}
          <Button
            label={form.editing ? t('form.edit.save') : t('form.save')}
            onPress={form.save}
            disabled={!form.canSave}
            dismissesKeyboard
          />
        </View>
      </ScrollView>

      {groupPickerOpen ? (
        <GroupPicker
          visible
          selectedGroupId={form.groupId}
          onClose={() => setGroupPickerOpen(false)}
          onSelect={form.chooseGroup}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.xl,
  },
  preview: {
    alignItems: 'center',
    gap: spacing.md,
  },
  previewName: {
    textAlign: 'center',
  },
  group: {
    gap: spacing.md,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    width: OPTION_SIZE,
    height: OPTION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOption: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconChecked: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  swatch: {
    borderRadius: radius.full,
  },
  swatchChecked: {
    borderWidth: 3,
    borderColor: colors.text,
  },
});
