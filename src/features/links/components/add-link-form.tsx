import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ImageWithFallback, Text, TextField } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { useAddLinkForm } from '../hooks/use-add-link-form';
import type { SavedLink } from '../types';

const PREVIEW_ASPECT_RATIO = 1.91;

export type AddLinkFormProps = {
  onSaved: (link: SavedLink) => void;
  /** Height of anything above the form (e.g. the navigation header), for keyboard avoidance. */
  keyboardVerticalOffset?: number;
};

/** Form to save a new link: the link, its title and image (prefilled from the page), and Save. */
export function AddLinkForm({ onSaved, keyboardVerticalOffset = 0 }: AddLinkFormProps) {
  const { t } = useTranslation(['addLink', 'common']);
  const insets = useSafeAreaInsets();
  const form = useAddLinkForm({ onSaved });

  const showComingSoon = (message: string) => Alert.alert(t('common:comingSoon.title'), message);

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
            autoFocus
          />
          {form.status === 'loading' ? (
            <View style={styles.status} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text variant="meta" color="textSecondary">
                {t('metadata.loading')}
              </Text>
            </View>
          ) : null}
          {form.status === 'failed' ? (
            <Text variant="meta" color="textSecondary" accessibilityLiveRegion="polite">
              {t('metadata.failed')}
            </Text>
          ) : null}
        </View>

        <TextField
          label={t('fields.title.label')}
          // The page title is what an empty title falls back to.
          placeholder={form.linkTitle ?? t('fields.title.placeholder')}
          value={form.title}
          onChangeText={form.changeTitle}
          onBlur={form.restoreTitleIfEmpty}
          error={form.titleMissing ? t('fields.title.missing') : undefined}
          returnKeyType="done"
        />

        {form.imageUrl ? (
          <ImageWithFallback
            // Remount on a new image so a previous load error doesn't stick.
            key={form.imageUrl}
            source={form.imageUrl}
            style={styles.preview}
            accessibilityLabel={t('fields.image.previewLabel')}
            testID="image-preview"
          />
        ) : null}

        <View style={styles.group}>
          <Button
            variant="secondary"
            icon="create_new_folder"
            label={t('actions.addToCollection')}
            onPress={() => showComingSoon(t('actions.collectionsComingSoon'))}
          />
          <Button
            variant="secondary"
            icon="sell"
            label={t('actions.addTags')}
            onPress={() => showComingSoon(t('actions.tagsComingSoon'))}
          />
        </View>

        <View style={styles.group}>
          {form.saveFailed ? (
            <Text variant="meta" color="danger" accessibilityLiveRegion="polite">
              {t('actions.saveFailed')}
            </Text>
          ) : null}
          <Button label={t('actions.save')} onPress={form.save} disabled={!form.canSave} />
        </View>
      </ScrollView>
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
});
