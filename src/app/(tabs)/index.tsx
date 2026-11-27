import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FAB_SIZE,
  Fab,
  ImageWithFallback,
  SearchField,
  SectionHeader,
  Text,
} from '@/components/ui';
import { CollectionRow, useCollections } from '@/features/collections';
import { countLinksByCollection, getRecentLinks, LinkCard, useLinks } from '@/features/links';
import { colors, radius, spacing } from '@/theme';

const RECENT_LIMIT = 5;
const CONTENT_MAX_WIDTH = 640;
const LOGO_SIZE = 72;

const logo = require('../../../assets/logo.svg');

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation(['home', 'common']);
  const { links } = useLinks();
  const { collections } = useCollections();
  const linkCounts = countLinksByCollection(links);
  const recentLinks = getRecentLinks(links, RECENT_LIMIT);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + spacing.xl, paddingBottom: FAB_SIZE + spacing.xxxl },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text variant="eyebrow" color="textSecondary">
                {t('header.eyebrow')}
              </Text>
              <Text variant="title" accessibilityRole="header">
                {t('header.title')}
              </Text>
            </View>
            <ImageWithFallback
              source={logo}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel={t('header.logoLabel')}
            />
          </View>

          <SearchField placeholder={t('search.placeholder')} />

          <View style={styles.section}>
            <SectionHeader
              title={t('collections.title')}
              action={{
                label: t('common:actions.seeAll'),
                accessibilityLabel: t('collections.seeAllLabel'),
                onPress: () => router.navigate('/collections'),
              }}
            />
            {collections.length > 0 ? (
              <View style={styles.list}>
                {collections.map((collection, index) => (
                  <View key={collection.id} style={index > 0 && styles.divider}>
                    <CollectionRow
                      collection={collection}
                      linkCount={linkCounts.get(collection.id) ?? 0}
                      onPress={({ id }) =>
                        router.push({ pathname: '/collection/[id]', params: { id } })
                      }
                    />
                  </View>
                ))}
              </View>
            ) : (
              <Text color="textSecondary">{t('collections.empty')}</Text>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader
              title={t('recent.title')}
              action={
                recentLinks.length > 0
                  ? {
                      label: t('common:actions.seeAll'),
                      accessibilityLabel: t('recent.seeAllLabel'),
                      onPress: () => router.push('/all-links'),
                    }
                  : undefined
              }
            />
            {recentLinks.length > 0 ? (
              <View style={styles.cards}>
                {recentLinks.map((link) => (
                  <LinkCard
                    key={link.id}
                    link={link}
                    onEdit={({ id }) =>
                      router.push({ pathname: '/edit-link/[id]', params: { id } })
                    }
                  />
                ))}
              </View>
            ) : (
              <Text color="textSecondary">{t('recent.empty')}</Text>
            )}
          </View>
        </View>
      </ScrollView>

      <Fab
        accessibilityLabel={t('addLink.label')}
        onPress={() => router.push('/add-link')}
        style={[styles.fab, { right: spacing.xl + insets.right }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end', // the logo's bottom lines up with the title's bottom
    gap: spacing.lg,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: radius.md,
  },
  section: {
    gap: spacing.lg,
  },
  list: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cards: {
    gap: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
  },
});
