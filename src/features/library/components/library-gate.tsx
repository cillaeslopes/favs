import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native'

import { Button, Text } from '@/components/ui'
import { AccountView, useAuth, useSignOut } from '@/features/auth'
import { CollectionsProvider } from '@/features/collections'
import { LinksProvider } from '@/features/links'
import { SharesProvider } from '@/features/shares'
import { colors, spacing } from '@/theme'

import { useLibraryData } from '../hooks/use-library-data'

/**
 * Lets the app in once there's an account and its data has loaded; before that, shows the sign-in
 * form, progress, or what went wrong with a way to try again.
 */
export function LibraryGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation('library')
  const auth = useAuth()

  if (auth.status === 'loading') {
    return <Loading message={t('loading')} />
  }
  if (auth.status !== 'signedIn') {
    return <AccountView title={t('welcome')} />
  }
  return (
    <AccountLibrary key={auth.user.uid} uid={auth.user.uid}>
      {children}
    </AccountLibrary>
  )
}

function AccountLibrary({
  uid,
  children,
}: {
  uid: string
  children: ReactNode
}) {
  const { t } = useTranslation('library')
  const { data, retry } = useLibraryData({
    uid,
    onNotUploaded: count =>
      Alert.alert(t('notUploaded.title'), t('notUploaded.message', { count })),
  })

  if (data.status === 'loading') {
    return <Loading message={t(data.uploading ? 'uploading' : 'loading')} />
  }
  if (data.status === 'failed') {
    return <Failed offline={data.offline} onRetry={retry} />
  }
  return (
    <CollectionsProvider initialData={data.collections}>
      <LinksProvider initialLinks={data.links}>
        <SharesProvider initialData={data.shares}>{children}</SharesProvider>
      </LinksProvider>
    </CollectionsProvider>
  )
}

function Loading({ message }: { message: string }) {
  return (
    <View style={styles.screen} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} size="large" />
      <Text color="textSecondary" style={styles.message}>
        {message}
      </Text>
    </View>
  )
}

function Failed({
  offline,
  onRetry,
}: {
  offline: boolean
  onRetry: () => void
}) {
  const { t } = useTranslation(['library', 'account'])
  const { signingOut, signOut } = useSignOut()

  async function leave() {
    if (!(await signOut())) {
      Alert.alert(t('account:signedIn.signOutFailed'))
    }
  }

  return (
    <View style={styles.screen}>
      <Text
        variant="subtitle"
        accessibilityRole="header"
        style={styles.message}
      >
        {t(offline ? 'offline.title' : 'failed.title')}
      </Text>
      <Text
        color="textSecondary"
        accessibilityLiveRegion="polite"
        style={styles.message}
      >
        {t(offline ? 'offline.message' : 'failed.message')}
      </Text>
      <Button icon="refresh" label={t('retry')} onPress={onRetry} />
      <Button
        variant="secondary"
        icon="logout"
        label={t('account:signedIn.signOut')}
        onPress={() => void leave()}
        disabled={signingOut}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  message: {
    textAlign: 'center',
  },
})
