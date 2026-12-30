import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Linking } from 'react-native'

import { getInstalledVersion } from '../services/installed-version'
import { fetchLatestVersion, getUpdateStatus } from '../services/latest-version'

/**
 * When the app opens, checks for a newer build (see `latest.json`) and, if there is one, says so
 * with a link to download it. Once per launch. Silent when the app is up to date, when the check
 * fails (e.g. offline) and in Expo Go (the installed build is unknown). Use once, in the root
 * layout; `ready` once the app is shown, so the dialog doesn't come before the first screen.
 */
export function useUpdatePrompt(ready: boolean) {
  const { t } = useTranslation('about')
  const checked = useRef(false)

  useEffect(() => {
    if (!ready || checked.current) {
      return
    }
    checked.current = true

    async function promptIfOutdated() {
      const installed = getInstalledVersion()
      if (installed.build === null) {
        return
      }
      const latest = await fetchLatestVersion()
      if (getUpdateStatus(installed, latest) !== 'outdated') {
        return
      }

      const version = t('versionWithBuild', {
        name: latest.name,
        build: latest.build,
      })
      Alert.alert(t('prompt.title'), t('prompt.message', { version }), [
        { text: t('prompt.later'), style: 'cancel' },
        {
          text: t('download'),
          onPress: async () => {
            try {
              await Linking.openURL(latest.url)
            } catch {
              Alert.alert(t('downloadFailed'))
            }
          },
        },
      ])
    }

    async function check() {
      try {
        await promptIfOutdated()
      } catch {
        // A failed check isn't worth interrupting for: the About page can check again.
      }
    }
    check()
  }, [ready, t])
}
