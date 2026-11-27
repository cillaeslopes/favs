import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon, ImageWithFallback, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { getDomain } from '../services/get-domain';
import { placeholderColorOf } from '../services/placeholder-color';
import type { SavedLink } from '../types';

const MAX_TAGS = 3;
const PREVIEW_SIZE = 88;

export type LinkCardProps = {
  link: SavedLink;
  onPressMenu: (link: SavedLink) => void;
};

/**
 * Saved link card: preview, title (2 lines), domain, up to 3 tags and an actions menu.
 * Title, tags and URL are user content: shown as-is, never translated.
 */
export function LinkCard({ link, onPressMenu }: LinkCardProps) {
  const { t } = useTranslation('home');
  const domain = getDomain(link.url);
  const tags = link.tags.slice(0, MAX_TAGS);

  async function openLink() {
    try {
      await Linking.openURL(link.url);
    } catch {
      Alert.alert(t('linkCard.openError'), link.url);
    }
  }

  return (
    <Pressable
      onPress={openLink}
      accessibilityRole="link"
      accessibilityLabel={`${link.title}, ${domain}`}
      accessibilityHint={t('linkCard.openHint')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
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
        {tags.length > 0 ? (
          <View style={styles.tags}>
            {tags.map((tag) => (
              <View key={tag} style={styles.tag}>
                <Text variant="label" color="onAccent">
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={() => onPressMenu(link)}
        accessibilityRole="button"
        accessibilityLabel={t('linkCard.moreActions', { title: link.title })}
        hitSlop={spacing.sm}
        style={({ pressed }) => [styles.menu, pressed && styles.menuPressed]}>
        <Icon name="more_vert" color="textSecondary" size={22} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: radius.md,
  },
  body: {
    flex: 1,
    gap: spacing.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.full,
    backgroundColor: colors.accentSubtle,
  },
  menu: {
    padding: spacing.xs,
    borderRadius: radius.full,
  },
  menuPressed: {
    backgroundColor: colors.primarySubtle,
  },
});
