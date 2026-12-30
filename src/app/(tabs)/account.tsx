import { useTranslation } from 'react-i18next';

import { AccountView } from '@/features/auth';

export default function AccountScreen() {
  const { t } = useTranslation();

  return <AccountView title={t('tabs.account')} />;
}
