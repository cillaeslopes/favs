import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { router } from 'expo-router'
import { Alert, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import CollectionsScreen from '@/app/(tabs)/collections'
import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { LinksProvider, type SavedLink } from '@/features/links'
import { SharesProvider } from '@/features/shares'
import { i18n } from '@/i18n'
import { savedLinks, seedApi } from '@/lib/test/fake-api'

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
    collectionIds: ['c1', 'c3'],
    createdAt: '2026-11-20T09:00:00Z',
  },
  {
    id: 'l2',
    title: 'Focaccia',
    url: 'https://example.com/focaccia',
    tags: [],
    collectionIds: ['c1'],
    createdAt: '2026-11-21T09:00:00Z',
  },
]

async function renderScreen() {
  seedApi({
    links,
    collections: mockCollections,
    groups: mockGroups,
  })
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{ collections: mockCollections, groups: mockGroups }}
      >
        <LinksProvider initialLinks={links}>
          <SharesProvider initialData={{ mine: [], saved: [] }}>
            <CollectionsScreen />
          </SharesProvider>
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

describe('<CollectionsScreen />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('shows the title and every collection with its link count', async () => {
    await renderScreen()

    expect(screen.getByRole('header', { name: 'Collections' })).toBeTruthy()
    expect(screen.getByLabelText('Recipes to try, 2 links')).toBeTruthy()
    expect(screen.getByLabelText('Reading list, 1 link')).toBeTruthy()
    expect(screen.getByLabelText('Travel ideas, No links')).toBeTruthy()
  })

  it('opens a collection', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderScreen()

    await fireEvent.press(screen.getByLabelText('Reading list, 1 link'))

    expect(push).toHaveBeenCalledWith({
      pathname: '/collection/[id]',
      params: { id: 'c3' },
    })
  })

  it('opens a group', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Weekend' }))

    expect(push).toHaveBeenCalledWith({
      pathname: '/group/[id]',
      params: { id: 'g1' },
    })
  })

  it('creates a collection from the + button', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderScreen()

    await fireEvent.press(
      screen.getByRole('button', { name: 'New collection' })
    )

    expect(push).toHaveBeenCalledWith('/new-collection')
  })

  it('takes the links out of deleted collections', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderScreen()

    await fireEvent(
      screen.getByLabelText('Recipes to try, 2 links'),
      'longPress'
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    const buttons: AlertButton[] = alert.mock.calls.at(-1)?.[2] ?? []
    await buttons.find(button => button.text === 'Delete')?.onPress?.()

    await waitFor(() =>
      expect(savedLinks().map(link => link.collectionIds)).toEqual([
        ['c3'],
        undefined,
      ])
    )
    expect(screen.queryByLabelText(/^Recipes to try/)).toBeNull()
    expect(screen.getByLabelText('Reading list, 1 link')).toBeTruthy()
  })
})
