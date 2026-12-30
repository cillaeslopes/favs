import { useTranslation } from 'react-i18next'
import { Alert } from 'react-native'

import { HeaderButton } from '@/components/ui'

import { useCollections } from '../hooks/use-collections'

export type DeleteCollectionButtonProps = {
  collection: { id: string; name: string }
  /**
   * After the collection is deleted: e.g. leave its screen and take it out of the links that were
   * in it (the links stay). Links know their collections, so that's up to the screen.
   */
  onDeleted: (collectionId: string) => void
}

/** Header button that deletes a collection after confirming. Its links stay in Favs. */
export function DeleteCollectionButton({
  collection,
  onDeleted,
}: DeleteCollectionButtonProps) {
  const { t } = useTranslation(['collections', 'common'])
  const { deleteCollections } = useCollections()

  function confirmDelete() {
    // The collection's name is user content: as-is, inside a translated sentence.
    Alert.alert(
      t('delete.titleNamed', { name: collection.name }),
      t('delete.message', { count: 1 }),
      [
        { text: t('common:actions.cancel'), style: 'cancel' },
        {
          text: t('delete.confirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCollections([collection.id])
            } catch {
              Alert.alert(t('delete.failed', { count: 1 }))
              return
            }
            onDeleted(collection.id)
          },
        },
      ]
    )
  }

  return (
    <HeaderButton
      icon="delete"
      accessibilityLabel={t('delete.button')}
      onPress={confirmDelete}
    />
  )
}
