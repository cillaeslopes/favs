import { useTranslation } from 'react-i18next'
import { Alert, Share } from 'react-native'

import { HeaderButton } from '@/components/ui'

import { useLinks } from '../hooks/use-links'
import { getRecentLinks } from '../services/get-recent-links'
import { buildShareText } from '../services/share-text'

export type ShareCollectionButtonProps = {
  collection: { id: string; name: string }
}

/**
 * Header button that shares a collection's links as text (its name, then `Title (url)` lines, in
 * the order the collection shows them) through the system share sheet, to any app. Hidden while
 * the collection has no links.
 */
export function ShareCollectionButton({
  collection,
}: ShareCollectionButtonProps) {
  const { t } = useTranslation()
  const { links } = useLinks()
  const collectionLinks = getRecentLinks(
    links.filter(link => link.collectionIds?.includes(collection.id))
  )

  if (collectionLinks.length === 0) {
    return null
  }

  async function share() {
    try {
      // `title` is the subject, for apps like email.
      await Share.share({
        title: collection.name,
        message: buildShareText(collection.name, collectionLinks),
      })
    } catch {
      Alert.alert(t('collection.shareFailed'))
    }
  }

  return (
    <HeaderButton
      icon="share"
      accessibilityLabel={t('collection.share')}
      onPress={share}
    />
  )
}
