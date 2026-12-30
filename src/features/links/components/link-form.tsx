import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  Button,
  Icon,
  ImageWithFallback,
  Text,
  TextField,
} from '@/components/ui'
import {
  CollectionChip,
  CollectionPicker,
  useCollections,
} from '@/features/collections'
import { colors, radius, spacing } from '@/theme'

import { useLinkForm } from '../hooks/use-link-form'
import { pickImageFromLibrary } from '../services/link-image'
import type { SavedLink } from '../types'
import { ImageSourceSheet } from './image-source-sheet'
import { PageCaptureModal } from './page-capture-modal'
import { TagChip } from './tag-chip'
import { TagsSheet } from './tags-sheet'

const PREVIEW_ASPECT_RATIO = 1.91

export type LinkFormProps = {
  /** The link to edit. Omit to add a new one. */
  link?: SavedLink
  /** Adding: collections the new link starts in, already selected (e.g. the one it's added from). */
  initialCollectionIds?: readonly string[]
  onSaved: (link: SavedLink) => void
  /** Height of anything above the form (e.g. the navigation header), for keyboard avoidance. */
  keyboardVerticalOffset?: number
}

/** Form to add or edit a link: the link, its title and image (prefilled from the page), Save. */
export function LinkForm({
  link,
  initialCollectionIds,
  onSaved,
  keyboardVerticalOffset = 0,
}: LinkFormProps) {
  const { t } = useTranslation(['addLink', 'common'])
  const insets = useSafeAreaInsets()
  const form = useLinkForm({ link, initialCollectionIds, onSaved })
  const [imageSheetOpen, setImageSheetOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false)
  const [tagsSheetOpen, setTagsSheetOpen] = useState(false)
  const selectedCollections = useCollections().collections.filter(collection =>
    form.collectionIds.includes(collection.id)
  )

  async function uploadImage() {
    try {
      const uri = await pickImageFromLibrary()
      if (uri) {
        form.chooseDeviceImage(uri)
      }
    } catch {
      Alert.alert(t('image.pickFailed'))
    }
  }

  return (
    // Android is edge-to-edge: the window doesn't resize for the keyboard, so pad the view instead.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={styles.flex}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.group}>
          <TextField
            label={t('fields.url.label')}
            placeholder={t('fields.url.placeholder')}
            value={form.url}
            onChangeText={form.changeUrl}
            onBlur={form.loadMetadata}
            onSubmitEditing={form.loadMetadata}
            error={form.urlInvalid ? t('fields.url.invalid') : undefined}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="url"
            returnKeyType="done"
            // Adding starts with the link; editing usually changes something else.
            autoFocus={!link}
          />
          {form.status === 'loading' ?
            <View style={styles.status} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text variant="meta" color="textSecondary">
                {t('metadata.loading')}
              </Text>
            </View>
          : null}
          {form.status === 'failed' ?
            <Text
              variant="meta"
              color="textSecondary"
              accessibilityLiveRegion="polite"
            >
              {t('metadata.failed')}
            </Text>
          : null}
        </View>

        <TextField
          label={t('fields.title.label')}
          // The page title is what an empty title falls back to.
          placeholder={form.linkTitle ?? t('fields.title.placeholder')}
          value={form.title}
          onChangeText={form.changeTitle}
          onClear={() => form.changeTitle('')}
          clearLabel={t('fields.title.clear')}
          onBlur={form.restoreTitleIfEmpty}
          error={form.titleMissing ? t('fields.title.missing') : undefined}
          returnKeyType="done"
        />

        {form.linkLoaded ?
          <Pressable
            onPress={() => setImageSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('image.changeLabel')}
            accessibilityHint={t('image.changeHint')}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <ImageWithFallback
              // Remount on a new image so a previous load error doesn't stick.
              key={form.imageUrl ?? 'none'}
              source={form.imageUrl}
              placeholderColor={form.placeholderColor}
              style={styles.preview}
              testID="image-preview"
            />
            <View style={styles.editBadge}>
              <Icon name="edit" color="onPrimary" size={20} />
            </View>
          </Pressable>
        : null}

        <View style={styles.group}>
          <Button
            variant="secondary"
            icon="create_new_folder"
            label={t('actions.addToCollection')}
            onPress={() => setCollectionPickerOpen(true)}
          />
          {selectedCollections.length > 0 ?
            <View style={styles.chips}>
              {selectedCollections.map(collection => (
                <CollectionChip
                  key={collection.id}
                  collection={collection}
                  onRemove={() => form.removeCollection(collection.id)}
                  // Names are user content: inserted as-is into a translated sentence.
                  removeLabel={t('collections.remove', {
                    name: collection.name,
                  })}
                />
              ))}
            </View>
          : null}
          <Button
            variant="secondary"
            icon="sell"
            label={t('actions.addTags')}
            onPress={() => setTagsSheetOpen(true)}
          />
          {form.tags.length > 0 ?
            <View style={styles.tags}>
              {form.tags.map(tag => (
                <TagChip
                  key={tag}
                  tag={tag}
                  onRemove={() => form.removeTag(tag)}
                  removeLabel={t('tags.remove', { tag })}
                />
              ))}
            </View>
          : null}
        </View>

        <View style={styles.group}>
          {form.saveFailed ?
            <Text
              variant="meta"
              color="danger"
              accessibilityLiveRegion="polite"
            >
              {t('actions.saveFailed')}
            </Text>
          : null}
          <Button
            label={t('actions.save')}
            onPress={form.save}
            disabled={!form.canSave}
            dismissesKeyboard
          />
        </View>
      </ScrollView>

      <ImageSourceSheet
        visible={imageSheetOpen}
        onClose={() => setImageSheetOpen(false)}
        onChooseLink={form.chooseImageLink}
        onChooseFromDevice={uploadImage}
        onCapturePage={form.pageUrl ? () => setCaptureOpen(true) : undefined}
        onRemove={form.imageUrl ? form.removeImage : undefined}
      />

      {captureOpen && form.pageUrl ?
        <PageCaptureModal
          visible
          url={form.pageUrl}
          onClose={() => setCaptureOpen(false)}
          onCaptured={form.chooseDeviceImage}
        />
      : null}

      {tagsSheetOpen ?
        <TagsSheet
          visible
          initialTags={form.tags}
          onClose={() => setTagsSheetOpen(false)}
          onDone={form.chooseTags}
        />
      : null}

      {collectionPickerOpen ?
        <CollectionPicker
          visible
          initialSelected={form.collectionIds}
          onClose={() => setCollectionPickerOpen(false)}
          onDone={form.chooseCollections}
        />
      : null}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.xl,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  group: {
    gap: spacing.md,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    width: '100%',
    // Open Graph images are usually 1200×630.
    aspectRatio: PREVIEW_ASPECT_RATIO,
    borderRadius: radius.lg,
  },
  pressed: {
    opacity: 0.8,
  },
  editBadge: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
})
