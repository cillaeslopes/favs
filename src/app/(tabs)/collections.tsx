import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComingSoon } from '@/components/coming-soon';

export default function CollectionsScreen() {
  const insets = useSafeAreaInsets();
  return <ComingSoon title="Collections" topInset={insets.top} />;
}
