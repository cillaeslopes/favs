import { useTranslation } from 'react-i18next';

/** Formats a version for display: `1.0.0 (3)`, or just the name when the build is unknown. */
export function useVersionLabel(): (version: { name: string; build: number | null }) => string {
  const { t } = useTranslation('about');
  return (version) =>
    version.build === null
      ? version.name
      : t('versionWithBuild', { name: version.name, build: version.build });
}
