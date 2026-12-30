import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { router } from 'expo-router'
import { Alert, BackHandler, Linking, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import {
  CollectionForm,
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { i18n } from '@/i18n'

import { AllLinks } from '../components/all-links'
import { LinksProvider } from '../hooks/use-links'
import { loadLinks } from '../services/links-storage'
import type { SavedLink } from '../types'

const sampleCollections = { collections: mockCollections, groups: mockGroups }

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link = (id: string, title: string, createdAt: string): SavedLink => ({
  id,
  title,
  url: `https://www.example.com/${id}`,
  tags: [],
  createdAt,
})

const links = [
  link('old', 'Oldest link', '2026-11-01T00:00:00Z'),
  link('new', 'Newest link', '2026-11-25T00:00:00Z'),
  link('mid', 'Middle link', '2026-11-10T00:00:00Z'),
]

async function renderAllLinks(
  initialLinks: SavedLink[] = links,
  onEdit = jest.fn(),
  { withNewCollectionScreen = false } = {}
) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={sampleCollections}>
        <LinksProvider initialLinks={initialLinks}>
          <AllLinks onEdit={onEdit} />
          {/* Stands in for the screen "New collection" navigates to (the push is mocked). */}
          {withNewCollectionScreen ?
            <CollectionForm onSaved={jest.fn()} />
          : null}
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

/** A card, by the start of its label: "Title, domain, Added <date>". */
const row = (title: string) =>
  screen.getByLabelText(new RegExp(`^${title}, example\\.com, `))

async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)[2]
  await buttons.find(button => button.text === text)?.onPress?.()
}

describe('<AllLinks />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('lists every link, newest first, with the count', async () => {
    await renderAllLinks()

    expect(screen.getByText('3 links')).toBeTruthy()
    const titles = screen
      .getAllByRole('link')
      .map(item =>
        (item.props.accessibilityLabel as string).replace(/, Added .*$/, '')
      )
    expect(titles).toEqual([
      'Newest link, example.com',
      'Middle link, example.com',
      'Oldest link, example.com',
    ])
  })

  it('uses the same cards as Home, with their actions menu', async () => {
    const onEdit = jest.fn()
    await renderAllLinks(links, onEdit)

    expect(screen.getByTestId('preview-new-fallback')).toBeTruthy()
    await fireEvent.press(
      screen.getByRole('button', { name: 'More actions for Middle link' }),
      {
        nativeEvent: { pageX: 360, pageY: 300 },
      }
    )
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledWith(links[2])
  })

  it('swaps the menu for a checkbox while selecting', async () => {
    await renderAllLinks()

    await fireEvent(row('Newest link'), 'longPress')

    expect(
      screen.queryByRole('button', { name: /More actions for/ })
    ).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))
    expect(
      screen.getAllByRole('button', { name: /More actions for/ })
    ).toHaveLength(3)
  })

  it("lists only a collection's links when given one", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <CollectionsProvider initialData={sampleCollections}>
          <LinksProvider
            initialLinks={[
              { ...links[0], collectionIds: ['c3'] },
              links[1],
              links[2],
            ]}
          >
            <AllLinks onEdit={jest.fn()} collectionId="c3" />
          </LinksProvider>
        </CollectionsProvider>
      </SafeAreaProvider>
    )

    expect(screen.getByText('1 link')).toBeTruthy()
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(row('Oldest link')).toBeTruthy()
  })

  it('says so when a collection has no links', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <CollectionsProvider initialData={sampleCollections}>
          <LinksProvider initialLinks={links}>
            <AllLinks onEdit={jest.fn()} collectionId="c3" />
          </LinksProvider>
        </CollectionsProvider>
      </SafeAreaProvider>
    )

    expect(screen.getByText('No links in this collection yet.')).toBeTruthy()
  })

  describe('add button', () => {
    async function renderCollection(collectionId: string, onAdd = jest.fn()) {
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <CollectionsProvider initialData={sampleCollections}>
            {/* The first link is in c3; c1 has none. */}
            <LinksProvider
              initialLinks={[{ ...links[0], collectionIds: ['c3'] }, links[1]]}
            >
              <AllLinks
                onEdit={jest.fn()}
                collectionId={collectionId}
                onAdd={onAdd}
              />
            </LinksProvider>
          </CollectionsProvider>
        </SafeAreaProvider>
      )
      return onAdd
    }

    it('adds a link from the list, when given `onAdd`', async () => {
      const onAdd = await renderCollection('c3')

      await fireEvent.press(screen.getByRole('button', { name: 'Add link' }))

      expect(onAdd).toHaveBeenCalledTimes(1)
    })

    it('shows on an empty collection too', async () => {
      await renderCollection('c1')

      expect(screen.getByText('No links in this collection yet.')).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Add link' })).toBeTruthy()
    })

    it('hides while selecting', async () => {
      await renderCollection('c3')

      await fireEvent.press(screen.getByRole('button', { name: 'Select' }))

      expect(screen.queryByRole('button', { name: 'Add link' })).toBeNull()
    })

    it("isn't there without `onAdd`", async () => {
      await renderAllLinks()

      expect(screen.queryByRole('button', { name: 'Add link' })).toBeNull()
    })
  })

  it('shows an empty state', async () => {
    await renderAllLinks([])

    expect(screen.getByText('No saved links yet.')).toBeTruthy()
  })

  it('opens a link when a row is pressed', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    await renderAllLinks()

    await fireEvent.press(row('Middle link'))

    expect(openURL).toHaveBeenCalledWith('https://www.example.com/mid')
  })

  it('starts selecting with a long press, then toggles rows instead of opening them', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    await renderAllLinks()

    await fireEvent(row('Middle link'), 'longPress')
    expect(screen.getByText('1 selected')).toBeTruthy()
    expect(row('Middle link')).toBeChecked()

    await fireEvent.press(row('Oldest link'))
    await fireEvent.press(row('Middle link'))

    expect(screen.getByText('1 selected')).toBeTruthy()
    expect(row('Oldest link')).toBeChecked()
    expect(row('Middle link')).not.toBeChecked()
    expect(openURL).not.toHaveBeenCalled()
  })

  it('selects from the toolbar: Select, Select all, Select none and Cancel', async () => {
    await renderAllLinks()

    await fireEvent.press(screen.getByRole('button', { name: 'Select' }))
    expect(screen.getByText('0 selected')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()

    await fireEvent.press(screen.getByRole('button', { name: 'Select all' }))
    expect(screen.getByText('3 selected')).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: 'Select none' }))
    expect(screen.getByText('0 selected')).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('3 links')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })

  it('leaves selection mode, not the screen, on the Android back button', async () => {
    const handlers: Parameters<typeof BackHandler.addEventListener>[1][] = []
    jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        handlers.push(handler)
        return { remove: () => handlers.splice(handlers.indexOf(handler), 1) }
      })
    await renderAllLinks()
    expect(handlers).toHaveLength(0)

    await fireEvent(row('Newest link'), 'longPress')
    let handled: boolean | null | undefined
    await act(async () => {
      handled = handlers.at(-1)?.({
        type: 'hardwareBackPress',
        timeStamp: Date.now(),
      })
    })

    expect(handled).toBe(true)
    expect(screen.getByText('3 links')).toBeTruthy()
    expect(handlers).toHaveLength(0)
  })

  it('deletes the selected links after confirmation, in one go', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderAllLinks()
    await fireEvent(row('Newest link'), 'longPress')
    await fireEvent.press(row('Oldest link'))

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(alert).toHaveBeenCalledWith(
      'Delete 2 links?',
      'They will be removed from Favs.',
      expect.any(Array)
    )
    await pressAlertButton(alert, 'Delete')

    await waitFor(() => expect(screen.getByText('1 link')).toBeTruthy())
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect((await loadLinks()).map(item => item.id)).toEqual(['mid'])
  })

  it('keeps the links and the selection when deletion is cancelled', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderAllLinks()
    await fireEvent(row('Newest link'), 'longPress')

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(alert).toHaveBeenCalledWith(
      'Delete 1 link?',
      'It will be removed from Favs.',
      expect.any(Array)
    )
    await pressAlertButton(alert, 'Cancel')

    expect(screen.getByText('1 selected')).toBeTruthy()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  })

  it('explains when deleting fails and keeps the selection', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    await renderAllLinks()
    await fireEvent(row('Newest link'), 'longPress')

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith(
        "Couldn't delete the link. Try again."
      )
    )
    expect(screen.getByText('1 selected')).toBeTruthy()
  })

  it('adds the selected links to the chosen collections, keeping their current ones', async () => {
    const withCollection = { ...links[0], collectionIds: ['c1'] }
    await renderAllLinks([withCollection, links[1], links[2]])
    await fireEvent(row('Oldest link'), 'longPress')
    await fireEvent.press(row('Newest link'))

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to collection' })
    )
    expect(
      screen.getByRole('checkbox', { name: 'Recipes to try' })
    ).not.toBeChecked()
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'Travel ideas' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.getByText('3 links')).toBeTruthy())
    const stored = await loadLinks()
    expect(stored.find(item => item.id === 'old')?.collectionIds).toEqual([
      'c1',
      'c2',
    ])
    expect(stored.find(item => item.id === 'new')?.collectionIds).toEqual([
      'c2',
    ])
    expect(stored.find(item => item.id === 'mid')).not.toHaveProperty(
      'collectionIds'
    )
  })

  it('adds the selected links to a collection created from the picker', async () => {
    jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderAllLinks(links, jest.fn(), { withNewCollectionScreen: true })
    await fireEvent(row('Oldest link'), 'longPress')
    await fireEvent.press(row('Newest link'))

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to collection' })
    )
    await fireEvent.press(
      screen.getByRole('button', { name: 'New collection' })
    )
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Podcasts')
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create collection' })
    )

    await waitFor(() => expect(screen.getByText('3 links')).toBeTruthy())
    const stored = await loadLinks()
    const created = stored.find(item => item.id === 'old')?.collectionIds
    expect(created).toHaveLength(1)
    expect(stored.find(item => item.id === 'new')?.collectionIds).toEqual(
      created
    )
    expect(stored.find(item => item.id === 'mid')).not.toHaveProperty(
      'collectionIds'
    )
  })

  it('keeps the selection when Done is pressed with no collection checked', async () => {
    const setItem = jest.spyOn(AsyncStorage, 'setItem')
    await renderAllLinks()
    await fireEvent(row('Newest link'), 'longPress')

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to collection' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

    expect(setItem).not.toHaveBeenCalled()
    expect(screen.getByText('1 selected')).toBeTruthy()
  })
})
