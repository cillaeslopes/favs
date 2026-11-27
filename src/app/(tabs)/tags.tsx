import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TagsOverview } from '@/features/links';

export default function TagsScreen() {
  const { t } = useTranslation();

  return (
    <TagsOverview
      title={t('tabs.tags')}
      onOpen={(tag) => router.push({ pathname: '/tag/[tag]', params: { tag } })}
    />
  );
}
