import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { TagsOverview } from '@/features/links';
import { colors, spacing } from '@/theme';

const CONTENT_MAX_WIDTH = 640;

export default function TagsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: insets.top + spacing.xl, paddingBottom: spacing.xxxl },
      ]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {t('tabs.tags')}
        </Text>
        <TagsOverview onOpen={(tag) => router.push({ pathname: '/tag/[tag]', params: { tag } })} />
      </View>
    </ScrollView>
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
});
