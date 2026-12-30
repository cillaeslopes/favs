import * as Clipboard from 'expo-clipboard'
import { useTranslation } from 'react-i18next'
import { Alert, Platform, ToastAndroid } from 'react-native'

import type { SavedLink } from '../types'

/** Android 13 (API 33) shows its own confirmation when an app copies to the clipboard. */
const SYSTEM_COPY_CONFIRMATION_API = 33

/** Copies a saved link's URL to the clipboard, confirms it, and explains when that fails. */
export function useCopyLink() {
  const { t } = useTranslation('home')

  return async function copyLink(link: SavedLink) {
    try {
      await Clipboard.setStringAsync(link.url)
    } catch {
      Alert.alert(t('linkCard.copyFailed'))
      return
    }
    // Older Android versions say nothing: confirm it ourselves (newer ones would show it twice).
    if (
      Platform.OS === 'android' &&
      Number(Platform.Version) < SYSTEM_COPY_CONFIRMATION_API
    ) {
      ToastAndroid.show(t('linkCard.copied'), ToastAndroid.SHORT)
    }
  }
}
