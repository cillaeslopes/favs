import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { HeaderButton, Text } from '@/components/ui'
import { DeleteCollectionButton, useCollection } from '@/features/collections'
import { AllLinks, ShareCollectionButton, useLinks } from '@/features/links'
import { spacing } from '@/theme'

export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const collection = useCollection(id)
  const { removeFromCollections } = useLinks()
  const { t } = useTranslation()

  // A stale link or deep link.
  if (!collection) {
    return (
      <View style={styles.notFound}>
        <Text color="textSecondary">{t('collectionNotFound')}</Text>
      </View>
    )
  }

  return (
    <>
      {/* The collection's name (user content) is the screen title. */}
      <Stack.Screen
        options={{
          title: collection.name,
          headerRight: () => (
            <View style={styles.headerActions}>
              <ShareCollectionButton collection={collection} />
              <HeaderButton
                icon="edit"
                accessibilityLabel={t('collection.edit')}
                onPress={() =>
                  router.push({
                    pathname: '/edit-collection/[id]',
                    params: { id: collection.id },
                  })
                }
              />
              <DeleteCollectionButton
                collection={collection}
                onDeleted={async collectionId => {
                  router.back()
                  try {
                    await removeFromCollections([collectionId])
                  } catch {
                    // The links stay; stale collection ids on them are ignored anyway.
                  }
                }}
              />
            </View>
          ),
        }}
      />
      <AllLinks
        collectionId={collection.id}
        onAdd={() =>
          router.push({
            pathname: '/add-link',
            params: { collectionId: collection.id },
          })
        }
        onEdit={link =>
          router.push({ pathname: '/edit-link/[id]', params: { id: link.id } })
        }
      />
    </>
  )
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  notFound: {
    padding: spacing.xl,
  },
})
