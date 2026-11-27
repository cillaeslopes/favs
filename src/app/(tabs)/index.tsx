import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FAB_SIZE,
  Fab,
  ImageWithFallback,
  SearchField,
  SectionHeader,
  Text,
} from '@/components/ui';
import { CollectionRow, mockCollections } from '@/features/collections';
import { getRecentLinks, LinkCard, mockLinks } from '@/features/links';
import { colors, radius, spacing } from '@/theme';

const RECENT_LIMIT = 5;
const CONTENT_MAX_WIDTH = 640;

const logo = require('../../../assets/logo.svg');

function showLinkActionsSoon() {
  Alert.alert('Coming soon', 'Link actions are on the way.');
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const recentLinks = getRecentLinks(mockLinks, RECENT_LIMIT);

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
                YOUR PERSONAL CORNER
              </Text>
              <Text variant="title" accessibilityRole="header">
                Keep the good stuff.
              </Text>
            </View>
            <ImageWithFallback
              source={logo}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel="Favs"
            />
          </View>

          <SearchField placeholder="Search your saved links" />

          <View style={styles.section}>
            <SectionHeader
              title="Collections"
              action={{
                label: 'See all',
                accessibilityLabel: 'See all collections',
                onPress: () => router.navigate('/collections'),
              }}
            />
            <View style={styles.list}>
              {mockCollections.map((collection, index) => (
                <View key={collection.id} style={index > 0 && styles.divider}>
                  <CollectionRow collection={collection} />
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Recently saved"
              action={{
                label: 'See all',
                accessibilityLabel: 'See all saved links',
                onPress: () => router.push('/all-links'),
              }}
            />
            <View style={styles.cards}>
              {recentLinks.map((link) => (
                <LinkCard key={link.id} link={link} onPressMenu={showLinkActionsSoon} />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <Fab
        accessibilityLabel="Add link"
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
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  logo: {
    width: 56,
    height: 56,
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
