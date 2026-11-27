import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComingSoon } from '@/components/coming-soon';

export default function TagsScreen() {
  const insets = useSafeAreaInsets();
  return <ComingSoon title="Tags" topInset={insets.top} />;
}
