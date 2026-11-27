import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FAB_SIZE, Fab, Text } from '@/components/ui';
import { CollectionsOverview } from '@/features/collections';
import { countLinksByCollection, useLinks } from '@/features/links';
import { colors, spacing } from '@/theme';

const CONTENT_MAX_WIDTH = 640;

export default function CollectionsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation(['collections', 'common']);
  const { links } = useLinks();

  const createCollection = () => router.push('/new-collection');

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + spacing.xl, paddingBottom: FAB_SIZE + spacing.xxxl },
        ]}>
        <View style={styles.content}>
          <Text variant="title" accessibilityRole="header">
            {t('common:tabs.collections')}
          </Text>
          <CollectionsOverview
            linkCounts={countLinksByCollection(links)}
            onOpen={({ id }) => router.push({ pathname: '/collection/[id]', params: { id } })}
            onCreate={createCollection}
          />
        </View>
      </ScrollView>

      <Fab
        accessibilityLabel={t('list.create')}
        onPress={createCollection}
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
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
  },
});
