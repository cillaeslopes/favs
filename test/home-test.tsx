import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import HomeScreen from '@/app/(tabs)/index'
import { LinksProvider, type SavedLink } from '@/features/links'
import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { clearLanguagePreference, i18n, setLanguage } from '@/i18n'

const sampleCollections = { collections: mockCollections, groups: mockGroups }

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const savedLink: SavedLink = {
  id: 'l1',
  title: 'A slow morning playlist',
  collectionIds: ['c1'],
  url: 'https://open.spotify.com',
  tags: [],
  createdAt: '2026-11-18T07:05:00Z',
}

async function renderHome(links: SavedLink[] = [savedLink]) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={sampleCollections}>
        <LinksProvider initialLinks={links}>
          <HomeScreen />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

describe('<HomeScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'))
  afterEach(async () => {
    jest.restoreAllMocks()
    await clearLanguagePreference()
  })

  it('renders the header, search and recent links, without collections', async () => {
    await renderHome()

    expect(screen.getByText('Your personal corner')).toBeTruthy()
    expect(screen.getByText('Keep the good stuff.')).toBeTruthy()
    expect(screen.getByPlaceholderText('Search your saved links')).toBeTruthy()
    expect(screen.getByText('Recently saved')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Export' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Import' })).toBeTruthy()
    // Collections live in their own tab.
    expect(screen.queryByText('Collections')).toBeNull()
    expect(screen.queryByLabelText(/^Recipes to try/)).toBeNull()
  })

  it('shows the saved links under Recently saved', async () => {
    await renderHome()

    expect(screen.getByText('A slow morning playlist')).toBeTruthy()
  })

  it('shows an empty state before any link is saved', async () => {
    await renderHome([])

    expect(screen.getByText('Links you save will show up here.')).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'See all saved links' })
    ).toBeNull()
  })

  it('opens the edit route from a link card menu', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderHome()

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'More actions for A slow morning playlist',
      }),
      { nativeEvent: { pageX: 360, pageY: 400 } }
    )
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Edit' }))

    expect(push).toHaveBeenCalledWith({
      pathname: '/edit-link/[id]',
      params: { id: 'l1' },
    })
  })

  it('navigates to the add-link route from the FAB', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderHome()

    await fireEvent.press(screen.getByRole('button', { name: 'Add link' }))

    expect(push).toHaveBeenCalledWith('/add-link')
  })

  it('opens the About page from the logo and from the version footer', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderHome()

    // The logo and the version footer ("Favs <version>") share the hint.
    const entries = screen.getAllByHintText('Opens the app version and updates')
    expect(entries).toHaveLength(2)
    expect(entries[0]).toHaveAccessibleName('Favs logo')
    for (const entry of entries) {
      await fireEvent.press(entry)
    }

    expect(push).toHaveBeenNthCalledWith(1, '/about')
    expect(push).toHaveBeenNthCalledWith(2, '/about')
  })

  it('opens the backup settings from the button at the bottom', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderHome()

    await fireEvent.press(screen.getByRole('button', { name: 'Backup' }))

    expect(push).toHaveBeenCalledWith('/backup')
  })

  it('opens all links from "See all" in Recently saved', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {})
    await renderHome()

    await fireEvent.press(
      screen.getByRole('button', { name: 'See all saved links' })
    )

    expect(push).toHaveBeenCalledWith('/all-links')
  })

  it('updates the UI when the language changes, without remounting', async () => {
    await renderHome()
    expect(screen.getByText('Keep the good stuff.')).toBeTruthy()

    await act(() => setLanguage('pt-BR'))

    expect(screen.getByText('Guarde o que vale a pena.')).toBeTruthy()
    expect(screen.getByText('Salvos recentemente')).toBeTruthy()
    expect(
      screen.getByPlaceholderText('Pesquise seus links salvos')
    ).toBeTruthy()
    expect(screen.getByText('Ver tudo')).toBeTruthy()
    // User content stays untouched.
    expect(screen.getByText('A slow morning playlist')).toBeTruthy()
  })

  describe('search', () => {
    const bread: SavedLink = {
      id: 'l2',
      title: 'Pão de queijo',
      url: 'https://www.example.com/bread',
      tags: ['baking'],
      createdAt: '2026-11-19T07:05:00Z',
    }
    const search = () => screen.getByPlaceholderText('Search your saved links')

    it('shows the matching links in place of the recent ones', async () => {
      await renderHome([savedLink, bread])

      await fireEvent.changeText(search(), 'pao')

      expect(screen.getByRole('header', { name: 'Results' })).toBeTruthy()
      expect(screen.getByText('1 link')).toBeTruthy()
      expect(screen.getByText('Pão de queijo')).toBeTruthy()
      expect(screen.queryByText('A slow morning playlist')).toBeNull()
      expect(screen.queryByText('Recently saved')).toBeNull()
    })

    it("finds links by their collections' names", async () => {
      await renderHome([savedLink, bread])

      await fireEvent.changeText(search(), 'recipes')

      expect(screen.getByText('A slow morning playlist')).toBeTruthy()
      expect(screen.queryByText('Pão de queijo')).toBeNull()
    })

    it('says so when nothing matches', async () => {
      await renderHome([savedLink, bread])

      await fireEvent.changeText(search(), '  zz   top ')

      expect(screen.getByText('No links match “zz top”.')).toBeTruthy()
    })

    it('goes back to the recent links when cleared', async () => {
      await renderHome([savedLink, bread])
      expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull()
      await fireEvent.changeText(search(), 'pao')

      await fireEvent.press(
        screen.getByRole('button', { name: 'Clear search' })
      )

      expect(search().props.value).toBe('')
      expect(screen.getByText('Recently saved')).toBeTruthy()
      expect(screen.getByText('A slow morning playlist')).toBeTruthy()
    })
  })
})
