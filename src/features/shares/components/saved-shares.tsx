import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import { CollectionRow } from '@/features/collections'
import { colors, radius, spacing } from '@/theme'

import { useShares } from '../hooks/use-shares'

export type SavedSharesProps = {
  /** Opens one. Navigation is up to the screen. */
  onOpen: (token: string) => void
}

/** Section with what others shared and the user kept to view. Nothing when there's none. */
export function SavedShares({ onOpen }: SavedSharesProps) {
  const { t } = useTranslation('shares')
  const { saved } = useShares()

  if (saved.length === 0) {
    return null
  }

  return (
    <View style={styles.section}>
      <Text color="textSecondary" accessibilityRole="header">
        {t('saved.title')}
      </Text>
      <View style={styles.card}>
        {saved.map(({ token, preview, linkCount }, index) => (
          <View key={token} style={index > 0 && styles.divider}>
            <CollectionRow
              collection={preview}
              linkCount={linkCount}
              onPress={() => onOpen(token)}
            />
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
})
