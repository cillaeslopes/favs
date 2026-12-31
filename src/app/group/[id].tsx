import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import { useGroup } from '@/features/collections'
import { AllLinks } from '@/features/links'
import { ShareButton } from '@/features/shares'
import { spacing } from '@/theme'

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const group = useGroup(id)
  const { t } = useTranslation()

  // A stale link or deep link.
  if (!group) {
    return (
      <View style={styles.notFound}>
        <Text color="textSecondary">{t('groupNotFound')}</Text>
      </View>
    )
  }

  return (
    <>
      {/* The group's name (user content) is the screen title. */}
      <Stack.Screen
        options={{
          title: group.name,
          headerRight: () => (
            <ShareButton
              target={{ type: 'group', id: group.id, name: group.name }}
            />
          ),
        }}
      />
      <AllLinks
        groupId={group.id}
        onEdit={link =>
          router.push({ pathname: '/edit-link/[id]', params: { id: link.id } })
        }
      />
    </>
  )
}

const styles = StyleSheet.create({
  notFound: {
    padding: spacing.xl,
  },
})
