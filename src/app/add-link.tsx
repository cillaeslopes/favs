import { router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { AddLinkForm } from '@/features/links';

export default function AddLinkScreen() {
  const headerHeight = useHeaderHeight();

  return <AddLinkForm keyboardVerticalOffset={headerHeight} onSaved={() => router.back()} />;
}
