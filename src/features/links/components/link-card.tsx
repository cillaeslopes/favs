import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon, ImageWithFallback, Menu, Text, type MenuAnchor } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { useLinks } from '../hooks/use-links';
import { getDomain } from '../services/get-domain';
import { placeholderColorOf } from '../services/placeholder-color';
import type { SavedLink } from '../types';

const MAX_TAGS = 3;
const PREVIEW_SIZE = 88;

export type LinkCardProps = {
  link: SavedLink;
  /** "Edit" in the actions menu. Navigation is up to the screen. */
  onEdit: (link: SavedLink) => void;
};

/**
 * Saved link card: preview, title (2 lines), domain, up to 3 tags and an actions menu
 * (edit, add to a collection, delete). Title, tags and URL are user content: shown as-is.
 */
export function LinkCard({ link, onEdit }: LinkCardProps) {
  const { t } = useTranslation(['home', 'common']);
  const { deleteLink } = useLinks();
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const domain = getDomain(link.url);
  const tags = link.tags.slice(0, MAX_TAGS);

  async function openLink() {
    try {
      await Linking.openURL(link.url);
    } catch {
      Alert.alert(t('linkCard.openError'), link.url);
    }
  }

  function confirmDelete() {
    Alert.alert(t('linkCard.delete.title'), t('linkCard.delete.message'), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('linkCard.delete.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLink(link.id);
          } catch {
            Alert.alert(t('linkCard.delete.failed'));
          }
        },
      },
    ]);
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
        // Anchor the menu where the user tapped (window coordinates, no async measuring).
        onPress={({ nativeEvent }) =>
          setMenuAnchor({ x: nativeEvent.pageX ?? 0, y: nativeEvent.pageY ?? 0 })
        }
        accessibilityRole="button"
        accessibilityLabel={t('linkCard.moreActions', { title: link.title })}
        hitSlop={spacing.sm}
        style={({ pressed }) => [styles.menu, pressed && styles.menuPressed]}>
        <Icon name="more_vert" color="textSecondary" size={22} />
      </Pressable>

      <Menu
        visible={menuAnchor !== null}
        anchor={menuAnchor ?? { x: 0, y: 0 }}
        onClose={() => setMenuAnchor(null)}
        closeLabel={t('linkCard.menu.close')}
        items={[
          {
            key: 'edit',
            label: t('linkCard.menu.edit'),
            icon: 'edit',
            onPress: () => onEdit(link),
          },
          {
            key: 'collection',
            label: t('linkCard.menu.addToCollection'),
            icon: 'create_new_folder',
            onPress: () =>
              Alert.alert(t('common:comingSoon.title'), t('linkCard.menu.collectionsComingSoon')),
          },
          {
            key: 'delete',
            label: t('linkCard.menu.delete'),
            icon: 'delete',
            destructive: true,
            onPress: confirmDelete,
          },
        ]}
      />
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
