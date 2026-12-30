import { router, Stack, useLocalSearchParams } from 'expo-router'

import { AllLinks } from '@/features/links'

export default function TagScreen() {
  const { tag } = useLocalSearchParams<{ tag: string }>()

  return (
    <>
      {/* The tag (user content) is the screen title. */}
      <Stack.Screen options={{ title: tag }} />
      <AllLinks
        tag={tag}
        onEdit={link =>
          router.push({ pathname: '/edit-link/[id]', params: { id: link.id } })
        }
      />
    </>
  )
}
