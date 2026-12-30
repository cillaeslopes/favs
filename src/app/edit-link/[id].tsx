import { router, useLocalSearchParams } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import { LinkForm, useLink } from '@/features/links'
import { spacing } from '@/theme'

export default function EditLinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const link = useLink(id)
  const headerHeight = useHeaderHeight()
  const { t } = useTranslation()

  // Deleted elsewhere, or a stale deep link.
  if (!link) {
    return (
      <View style={styles.notFound}>
        <Text color="textSecondary">{t('linkNotFound')}</Text>
      </View>
    )
  }

  return (
    <LinkForm
      link={link}
      keyboardVerticalOffset={headerHeight}
      onSaved={() => router.back()}
    />
  )
}

const styles = StyleSheet.create({
  notFound: {
    padding: spacing.xl,
  },
})
