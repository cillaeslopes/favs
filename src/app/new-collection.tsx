import { router } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'

import { CollectionForm } from '@/features/collections'

export default function NewCollectionScreen() {
  const headerHeight = useHeaderHeight()

  return (
    <CollectionForm
      keyboardVerticalOffset={headerHeight}
      onSaved={() => router.back()}
    />
  )
}
