import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { LinkForm } from '@/features/links';

export default function AddLinkScreen() {
  const headerHeight = useHeaderHeight();
  // Opened from a collection: the new link starts in it.
  const { collectionId } = useLocalSearchParams<{ collectionId?: string }>();

  return (
    <LinkForm
      initialCollectionIds={collectionId ? [collectionId] : []}
      keyboardVerticalOffset={headerHeight}
      onSaved={() => router.back()}
    />
  );
}
