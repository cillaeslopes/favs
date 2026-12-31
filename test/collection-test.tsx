import { fireEvent, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'
import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import CollectionScreen from '@/app/collection/[id]'
import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { LinksProvider, type SavedLink } from '@/features/links'
import { SharesProvider } from '@/features/shares'
import { i18n } from '@/i18n'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const links: SavedLink[] = [
  {
    id: 'l1',
    title: 'Sourdough',
    url: 'https://example.com/sourdough',
    tags: [],
    collectionIds: ['c1'],
    createdAt: '2026-11-20T09:00:00Z',
  },
  {
    id: 'l2',
    title: 'Beach guide',
    url: 'https://example.com/beach',
    tags: [],
    createdAt: '2026-11-21T09:00:00Z',
  },
]

function Layout() {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{ collections: mockCollections, groups: mockGroups }}
      >
        <LinksProvider initialLinks={links}>
          <SharesProvider initialData={{ mine: [], saved: [] }}>
            <Stack />
          </SharesProvider>
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

/** Stands in for the Add link screen, to check where the page navigates. */
function AddLinkStub() {
  return null
}

async function openAt(url: string) {
  await renderRouter(
    {
      '_layout': Layout,
      'collection/[id]': CollectionScreen,
      'add-link': AddLinkStub,
    },
    { initialUrl: url }
  )
}

describe('<CollectionScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'))

  // The native stack header (with the collection's name as title) isn't rendered under Jest.
  it("lists only the collection's links", async () => {
    await openAt('/collection/c1')

    expect(
      await screen.findByLabelText(/^Sourdough, example\.com, /)
    ).toBeTruthy()
    expect(screen.getByText('1 link')).toBeTruthy()
    expect(screen.queryByLabelText(/^Beach guide, example\.com, /)).toBeNull()
  })

  it('adds a link to the collection: opens Add link with it selected', async () => {
    await openAt('/collection/c1')

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add link' })
    )

    expect(screen).toHavePathname('/add-link')
    expect(screen).toHaveSearchParams({ collectionId: 'c1' })
  })

  it('says so when the collection no longer exists', async () => {
    await openAt('/collection/gone')

    expect(
      await screen.findByText('This collection no longer exists.')
    ).toBeTruthy()
  })
})
