import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import {
  Alert,
  Linking,
  Platform,
  ToastAndroid,
  type AlertButton,
} from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import {
  CollectionForm,
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { i18n } from '@/i18n'

import { LinkCard } from '../components/link-card'
import { LinksProvider, useLinks } from '../hooks/use-links'
import { loadLinks } from '../services/links-storage'
import type { SavedLink } from '../types'

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }))

const sampleCollections = { collections: mockCollections, groups: mockGroups }

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link: SavedLink = {
  id: 'l1',
  title: 'Designing calm interfaces',
  url: 'https://www.smashingmagazine.com/category/design',
  tags: ['design', 'ux', 'reading', 'later'],
  createdAt: '2026-11-25T12:00:00Z',
}

/** Renders the card for every link in the store, like a list screen would. */
function Cards({ onEdit }: { onEdit: (link: SavedLink) => void }) {
  const { links } = useLinks()
  return links.map(item => (
    <LinkCard key={item.id} link={item} onEdit={onEdit} />
  ))
}

async function renderCard(
  initialLinks: SavedLink[] = [link],
  onEdit = jest.fn(),
  { withNewCollectionScreen = false } = {}
) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={sampleCollections}>
        <LinksProvider initialLinks={initialLinks}>
          <Cards onEdit={onEdit} />
          {/* Stands in for the screen "New collection" navigates to (the push is mocked). */}
          {withNewCollectionScreen ?
            <CollectionForm onSaved={jest.fn()} />
          : null}
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
  return onEdit
}

async function openMenu() {
  await fireEvent.press(
    screen.getByRole('button', { name: `More actions for ${link.title}` }),
    {
      nativeEvent: { pageX: 360, pageY: 200 },
    }
  )
}

/** Presses a button of the last `Alert.alert` call. */
/** The swipeable's `close` (see the swipeable mock in jest.setup.ts). */
const swipeableClose: jest.Mock = jest.requireMock(
  'react-native-gesture-handler/ReanimatedSwipeable'
).swipeableClose

async function swipe(direction: 'left' | 'right', id = link.id) {
  await fireEvent(
    screen.getByTestId(`swipeable-${id}`),
    'swipeableOpen',
    direction
  )
}

async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)[2]
  await buttons.find(button => button.text === text)?.onPress?.()
}

describe('<LinkCard />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('shows the title, the domain and at most three tags', async () => {
    await renderCard()

    expect(screen.getByText('Designing calm interfaces')).toBeTruthy()
    expect(screen.getByText('smashingmagazine.com')).toBeTruthy()
    expect(screen.getByText('design')).toBeTruthy()
    expect(screen.getByText('ux')).toBeTruthy()
    expect(screen.getByText('reading')).toBeTruthy()
    expect(screen.queryByText('later')).toBeNull()
  })

  it('opens the URL when the card is pressed', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    await renderCard()

    await fireEvent.press(
      screen.getByRole('link', { name: /Designing calm interfaces/ })
    )

    expect(openURL).toHaveBeenCalledWith(link.url)
  })

  // Noon UTC: the same calendar day in any time zone the tests might run in.
  it('shows when the link was added, in the current language', async () => {
    await renderCard()

    expect(screen.getByText('Added Nov 25, 2026')).toBeTruthy()
    expect(
      screen.getByLabelText(
        'Designing calm interfaces, smashingmagazine.com, Added Nov 25, 2026'
      )
    ).toBeTruthy()

    await act(() => i18n.changeLanguage('pt-BR'))
    expect(screen.getByText('Adicionado em 25 de nov. de 2026')).toBeTruthy()
  })

  it('opens the actions menu, not the URL, from the menu button', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    await renderCard()

    await openMenu()

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: 'Copy link' })).toBeTruthy()
    expect(
      screen.getByRole('menuitem', { name: 'Add to collection' })
    ).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeTruthy()
    expect(openURL).not.toHaveBeenCalled()
  })

  it('closes the menu from the backdrop', async () => {
    await renderCard()
    await openMenu()

    await fireEvent.press(screen.getByRole('button', { name: 'Close menu' }))

    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull()
  })

  it('hands the link to onEdit and closes the menu', async () => {
    const onEdit = await renderCard(undefined, jest.fn())
    await openMenu()

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledWith(link)
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull()
  })

  describe('copy link', () => {
    const setString = jest.mocked(Clipboard.setStringAsync)

    it('copies the URL and closes the menu', async () => {
      setString.mockResolvedValue(true)
      await renderCard()
      await openMenu()

      await fireEvent.press(screen.getByRole('menuitem', { name: 'Copy link' }))

      expect(setString).toHaveBeenCalledWith(link.url)
      expect(screen.queryByRole('menuitem', { name: 'Copy link' })).toBeNull()
    })

    it('confirms it only on Android versions that say nothing themselves', async () => {
      setString.mockResolvedValue(true)
      const toast = jest
        .spyOn(ToastAndroid, 'show')
        .mockImplementation(() => {})
      jest.replaceProperty(Platform, 'OS', 'android')
      const version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(32)
      await renderCard()
      await openMenu()
      await fireEvent.press(screen.getByRole('menuitem', { name: 'Copy link' }))
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith('Link copied', ToastAndroid.SHORT)
      )

      toast.mockClear()
      version.mockReturnValue(33)
      await openMenu()
      await fireEvent.press(screen.getByRole('menuitem', { name: 'Copy link' }))
      await waitFor(() => expect(setString).toHaveBeenCalledTimes(2))
      expect(toast).not.toHaveBeenCalled()
    })

    it('explains when copying fails', async () => {
      setString.mockRejectedValue(new Error('no clipboard'))
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderCard()
      await openMenu()

      await fireEvent.press(screen.getByRole('menuitem', { name: 'Copy link' }))

      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith("Couldn't copy the link. Try again.")
      )
    })
  })

  describe('add to collection', () => {
    async function openCollectionPicker() {
      await openMenu()
      await fireEvent.press(
        screen.getByRole('menuitem', { name: 'Add to collection' })
      )
    }

    it('saves the collections checked in the picker', async () => {
      await renderCard()
      await openCollectionPicker()

      expect(
        screen.getByRole('checkbox', { name: 'Reading list' })
      ).not.toBeChecked()
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Reading list' })
      )
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Recipes to try' })
      )
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

      expect(screen.queryByRole('button', { name: 'Done' })).toBeNull()
      await waitFor(async () =>
        expect((await loadLinks())[0].collectionIds).toEqual(['c1', 'c3'])
      )
    })

    it('starts from the collections the link is in, and can remove it from one', async () => {
      await renderCard([{ ...link, collectionIds: ['c3'] }])
      await openCollectionPicker()

      expect(
        screen.getByRole('checkbox', { name: 'Reading list' })
      ).toBeChecked()
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Reading list' })
      )
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

      await waitFor(async () =>
        expect((await loadLinks())[0]).not.toHaveProperty('collectionIds')
      )
    })

    it('adds the link to a collection created from the picker', async () => {
      jest.spyOn(router, 'push').mockImplementation(() => {})
      await renderCard([link], jest.fn(), { withNewCollectionScreen: true })
      await openCollectionPicker()

      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Reading list' })
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'New collection' })
      )
      expect(router.push).toHaveBeenCalledWith('/new-collection')
      await fireEvent.changeText(screen.getByLabelText('Name'), 'Podcasts')
      await fireEvent.press(
        screen.getByRole('button', { name: 'Create collection' })
      )

      await waitFor(async () =>
        expect((await loadLinks())[0].collectionIds).toHaveLength(2)
      )
      const [checked, created] = (await loadLinks())[0].collectionIds ?? []
      expect(checked).toBe('c3')
      expect(['c1', 'c2', 'c3', 'c4', 'c5']).not.toContain(created)
    })

    it('changes nothing when closed without Done', async () => {
      await renderCard()
      await openCollectionPicker()

      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Reading list' })
      )
      // The backdrop is hidden from screen readers (the panel is modal); a tap still closes it.
      await fireEvent.press(
        screen.getByRole('button', {
          name: 'Close',
          includeHiddenElements: true,
        })
      )

      expect(screen.queryByRole('button', { name: 'Done' })).toBeNull()
      expect(await loadLinks()).toEqual([])
    })

    it('explains when saving the collections fails', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      jest
        .spyOn(AsyncStorage, 'setItem')
        .mockRejectedValueOnce(new Error('disk full'))
      await renderCard()
      await openCollectionPicker()

      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Reading list' })
      )
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          "Couldn't update the collections. Try again."
        )
      )
    })
  })

  it('deletes the link after confirmation', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderCard()
    await openMenu()

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(alert).toHaveBeenCalledWith(
      'Delete link?',
      'This link will be removed from Favs.',
      expect.any(Array),
      expect.objectContaining({ cancelable: true })
    )

    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(screen.queryByText('Designing calm interfaces')).toBeNull()
    )
    expect(await loadLinks()).toEqual([])
  })

  it('keeps the link when deletion is cancelled', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderCard()
    await openMenu()
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }))

    await pressAlertButton(alert, 'Cancel')

    expect(screen.getByText('Designing calm interfaces')).toBeTruthy()
  })

  describe('swiping', () => {
    it('deletes when swiped right, after confirmation', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderCard()

      await swipe('right')
      expect(alert).toHaveBeenCalledWith(
        'Delete link?',
        'This link will be removed from Favs.',
        expect.any(Array),
        expect.objectContaining({ cancelable: true })
      )
      await pressAlertButton(alert, 'Delete')

      await waitFor(() =>
        expect(screen.queryByText('Designing calm interfaces')).toBeNull()
      )
      expect(await loadLinks()).toEqual([])
    })

    it('slides the card back and keeps the link when deleting is cancelled', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderCard()

      await swipe('right')
      await pressAlertButton(alert, 'Cancel')

      expect(swipeableClose).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Designing calm interfaces')).toBeTruthy()
    })

    it('slides the card back when the dialog is dismissed', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderCard()

      await swipe('right')
      alert.mock.calls.at(-1)?.[3]?.onDismiss?.()

      expect(swipeableClose).toHaveBeenCalledTimes(1)
    })

    it('edits when swiped left, and is back in place afterwards', async () => {
      const onEdit = await renderCard()

      await swipe('left')

      expect(onEdit).toHaveBeenCalledWith(link)
      expect(swipeableClose).toHaveBeenCalledTimes(1)
    })

    it('starts swiping only after a clear sideways move, and runs an action only past the threshold', async () => {
      await renderCard()

      const swipeable = screen.getByTestId(`swipeable-${link.id}`)
      expect(swipeable).toHaveProp('dragOffsetFromLeft', 30)
      expect(swipeable).toHaveProp('dragOffsetFromRight', -30)
      expect(swipeable).toHaveProp('leftThreshold', 120)
      expect(swipeable).toHaveProp('rightThreshold', 120)
    })

    it("can't be swiped while selecting", async () => {
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <CollectionsProvider initialData={sampleCollections}>
            <LinksProvider initialLinks={[link]}>
              <LinkCard
                link={link}
                onEdit={jest.fn()}
                selection={{
                  active: true,
                  selected: false,
                  onToggle: jest.fn(),
                  onLongPress: jest.fn(),
                }}
              />
            </LinksProvider>
          </CollectionsProvider>
        </SafeAreaProvider>
      )

      expect(screen.getByTestId(`swipeable-${link.id}`)).toHaveProp(
        'enabled',
        false
      )
    })
  })

  it('explains when deleting fails, and keeps the link', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    await renderCard()
    await openMenu()
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }))

    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith(
        "Couldn't delete the link. Try again."
      )
    )
    expect(screen.getByText('Designing calm interfaces')).toBeTruthy()
  })
})
