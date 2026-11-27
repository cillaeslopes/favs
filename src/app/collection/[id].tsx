import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HeaderButton, Text } from '@/components/ui';
import { useCollection } from '@/features/collections';
import { AllLinks } from '@/features/links';
import { spacing } from '@/theme';

export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = useCollection(id);
  const { t } = useTranslation();

  // A stale link or deep link.
  if (!collection) {
    return (
      <View style={styles.notFound}>
        <Text color="textSecondary">{t('collectionNotFound')}</Text>
      </View>
    );
  }

  return (
    <>
      {/* The collection's name (user content) is the screen title. */}
      <Stack.Screen
        options={{
          title: collection.name,
          headerRight: () => (
            <HeaderButton
              icon="edit"
              accessibilityLabel={t('collection.edit')}
              onPress={() =>
                router.push({ pathname: '/edit-collection/[id]', params: { id: collection.id } })
              }
            />
          ),
        }}
      />
      <AllLinks
        collectionId={collection.id}
        onEdit={(link) => router.push({ pathname: '/edit-link/[id]', params: { id: link.id } })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  notFound: {
    padding: spacing.xl,
  },
});
