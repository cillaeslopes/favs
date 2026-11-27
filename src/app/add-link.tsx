import { router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { LinkForm } from '@/features/links';

export default function AddLinkScreen() {
  const headerHeight = useHeaderHeight();

  return <LinkForm keyboardVerticalOffset={headerHeight} onSaved={() => router.back()} />;
}
