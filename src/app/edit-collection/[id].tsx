import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { CollectionForm, useCollection } from '@/features/collections';
import { spacing } from '@/theme';

export default function EditCollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = useCollection(id);
  const headerHeight = useHeaderHeight();
  const { t } = useTranslation();

  // Deleted elsewhere, or a stale deep link.
  if (!collection) {
    return (
      <View style={styles.notFound}>
        <Text color="textSecondary">{t('collectionNotFound')}</Text>
      </View>
    );
  }

  return (
    <CollectionForm
      collection={collection}
      keyboardVerticalOffset={headerHeight}
      onSaved={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  notFound: {
    padding: spacing.xl,
  },
});
