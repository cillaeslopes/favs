import { router } from 'expo-router'

import { AllLinks } from '@/features/links'

export default function AllLinksScreen() {
  return (
    <AllLinks
      onEdit={({ id }) =>
        router.push({ pathname: '/edit-link/[id]', params: { id } })
      }
    />
  )
}
