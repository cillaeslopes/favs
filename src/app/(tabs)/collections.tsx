import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { CollectionsOverview } from '@/features/collections'
import { countLinksByCollection, useLinks } from '@/features/links'
import { SavedShares } from '@/features/shares'

export default function CollectionsScreen() {
  const { t } = useTranslation()
  const { links, removeFromCollections } = useLinks()

  return (
    <CollectionsOverview
      title={t('tabs.collections')}
      linkCounts={countLinksByCollection(links)}
      onOpen={({ id }) =>
        router.push({ pathname: '/collection/[id]', params: { id } })
      }
      onOpenGroup={({ id }) =>
        router.push({ pathname: '/group/[id]', params: { id } })
      }
      onCreate={() => router.push('/new-collection')}
      // Links know their collections: take them out of the deleted ones.
      onDeleted={removeFromCollections}
    >
      <SavedShares
        onOpen={token =>
          router.push({ pathname: '/s/[token]', params: { token } })
        }
      />
    </CollectionsOverview>
  )
}
