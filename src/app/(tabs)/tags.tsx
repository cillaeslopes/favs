import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComingSoon } from '@/components/coming-soon';

export default function TagsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.tags')} topInset={insets.top} />;
}
