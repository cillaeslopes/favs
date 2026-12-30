import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, ImageWithFallback, Text } from '@/components/ui'
import { colors, spacing } from '@/theme'

import { useUpdateCheck } from '../hooks/use-update-check'
import { useVersionLabel } from '../hooks/use-version-label'

const LOGO_SIZE = 128

const logo = require('../../../../assets/logo.svg')

/**
 * The About page: the app's logo and installed version, and whether a newer build can be
 * downloaded. Checks each time it's shown; if the check fails, it says the version is the latest.
 */
export function AboutFavs() {
  const { t } = useTranslation('about')
  const insets = useSafeAreaInsets()
  const versionLabel = useVersionLabel()
  const { installed, check } = useUpdateCheck()

  async function download(url: string) {
    try {
      await Linking.openURL(url)
    } catch {
      Alert.alert(t('downloadFailed'))
    }
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <View style={styles.identity}>
        {/* Decorative: the screen title already names the app. */}
        <ImageWithFallback
          source={logo}
          style={styles.logo}
          contentFit="contain"
        />
        <Text variant="meta" color="textSecondary">
          {t('installed', { version: versionLabel(installed) })}
        </Text>
      </View>

      <View style={styles.update} accessibilityLiveRegion="polite">
        {check.state === 'checking' ?
          <View style={styles.row}>
            <ActivityIndicator color={colors.primary} />
            <Text color="textSecondary">{t('checking')}</Text>
          </View>
        : null}

        {check.state === 'latest' ?
          <Text style={styles.centered}>{t('upToDate')}</Text>
        : null}

        {check.state === 'outdated' || check.state === 'unknown' ?
          <>
            <Text style={styles.centered}>
              {
                check.state === 'outdated' ?
                  t('updateAvailable', { version: versionLabel(check.latest) })
                  // Expo Go: the installed build is unknown, so just say what's published.
                : t('latestPublished', { version: versionLabel(check.latest) })
              }
            </Text>
            <Button
              icon="download"
              label={t('download')}
              onPress={() => void download(check.latest.url)}
            />
          </>
        : null}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xxl,
    padding: spacing.xl,
  },
  identity: {
    alignItems: 'center',
    gap: spacing.md,
    // Some air below the header, so the logo doesn't sit right under it.
    marginTop: spacing.xxl,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  update: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  centered: {
    textAlign: 'center',
  },
})
