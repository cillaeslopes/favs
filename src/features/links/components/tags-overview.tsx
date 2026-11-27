import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, SearchField, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { useLinks } from '../hooks/use-links';
import { matchTags, normalizeTag, tagUsage } from '../services/tags';

export type TagsOverviewProps = {
  /** Opens a tag's links. Navigation is up to the screen. */
  onOpen: (tag: string) => void;
};

/**
 * Every tag in use, most used first, with how many links have it, and a search that narrows the
 * list (case and accents ignored). Tags are user content: shown as-is.
 */
export function TagsOverview({ onOpen }: TagsOverviewProps) {
  const { t } = useTranslation('tags');
  const { links } = useLinks();
  const [query, setQuery] = useState('');
  const usage = tagUsage(links);
  const matches = matchTags(query, usage);

  if (usage.length === 0) {
    return <Text color="textSecondary">{t('empty')}</Text>;
  }

  return (
    <View style={styles.container}>
      <SearchField
        placeholder={t('search.placeholder')}
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {matches.length === 0 ? (
        <Text color="textSecondary" accessibilityLiveRegion="polite">
          {t('search.noMatches', { query: normalizeTag(query) ?? query })}
        </Text>
      ) : (
        <View style={styles.card}>
          {matches.map(({ tag, count }, index) => {
            const countLabel = t('linkCount', { count });
            return (
              <Pressable
                key={tag}
                onPress={() => onOpen(tag)}
                accessibilityRole="button"
                accessibilityLabel={`${tag}, ${countLabel}`}
                accessibilityHint={t('row.hint')}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.iconBox}>
                  <Icon name="sell" color="onAccent" size={18} />
                </View>
                <View style={styles.text}>
                  <Text numberOfLines={1}>{tag}</Text>
                  <Text variant="meta" color="textSecondary">
                    {countLabel}
                  </Text>
                </View>
                <Icon name="chevron_right" color="textSecondary" size={24} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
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
});
