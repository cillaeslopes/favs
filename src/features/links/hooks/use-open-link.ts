import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import type { SavedLink } from '../types';

/** Opens a saved link in the browser (or its app), and explains when that fails. */
export function useOpenLink() {
  const { t } = useTranslation();

  return async function openLink(link: SavedLink) {
    try {
      await Linking.openURL(link.url);
    } catch {
      Alert.alert(t('link.openError'), link.url);
    }
  };
}
