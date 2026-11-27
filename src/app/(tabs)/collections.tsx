import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComingSoon } from '@/components/coming-soon';

export default function CollectionsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.collections')} topInset={insets.top} />;
}
