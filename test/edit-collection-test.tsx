import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { router, Stack } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import EditCollectionScreen from '@/app/edit-collection/[id]'
import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
  useCollection,
} from '@/features/collections'
import { i18n } from '@/i18n'
import { Text } from '@/components/ui'
import { seedApi } from '@/lib/test/fake-api'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

/** Shows the stored name of c3, to see the edit land after the form goes back. */
function ReadingListName() {
  return <Text>{useCollection('c3')?.name}</Text>
}

function Layout() {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{ collections: mockCollections, groups: mockGroups }}
      >
        <Stack />
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

async function openAt(url: string) {
  seedApi({ collections: mockCollections, groups: mockGroups })
  await renderRouter(
    {
      '_layout': Layout,
      'index': ReadingListName,
      'edit-collection/[id]': EditCollectionScreen,
    },
    { initialUrl: url }
  )
}

describe('<EditCollectionScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'))

  it('edits the collection and goes back', async () => {
    await openAt('/')
    expect(await screen.findByText('Reading list')).toBeTruthy()
    await act(async () => router.push('/edit-collection/c3'))

    const name = await screen.findByLabelText('Name')
    expect(name.props.value).toBe('Reading list')
    await fireEvent.changeText(name, 'Books')
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByLabelText('Name')).toBeNull())
    expect(screen.getByText('Books')).toBeTruthy()
  })

  it('says so when the collection no longer exists', async () => {
    await openAt('/edit-collection/gone')

    expect(
      await screen.findByText('This collection no longer exists.')
    ).toBeTruthy()
  })
})
