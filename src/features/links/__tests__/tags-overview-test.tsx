import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { TagsOverview } from '../components/tags-overview'
import { LinksProvider } from '../hooks/use-links'
import { loadLinks } from '../services/links-storage'
import type { SavedLink } from '../types'

const link = (id: string, tags: string[]): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags,
  createdAt: '2026-11-01T00:00:00Z',
})

const links = [
  link('a', ['Café', 'recipes']),
  link('b', ['recipes', 'travel']),
  link('c', ['recipes']),
]

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

async function renderOverview(initialLinks: SavedLink[] = links) {
  const onOpen = jest.fn()
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <LinksProvider initialLinks={initialLinks}>
        <TagsOverview title="Tags" onOpen={onOpen} />
      </LinksProvider>
    </SafeAreaProvider>
  )
  return onOpen
}

/** Tag rows (buttons, or checkboxes while selecting), by accessibility label. */
const rowLabels = () =>
  screen
    .getAllByLabelText(/, \d+ links?$/)
    .map(row => row.props.accessibilityLabel as string)

const row = (tag: string) => screen.getByLabelText(new RegExp(`^${tag}, `))

async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)[2]
  await buttons.find(button => button.text === text)?.onPress?.()
}

describe('<TagsOverview />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('lists every tag, most used first, with how many links have it', async () => {
    await renderOverview()

    expect(rowLabels()).toEqual([
      'recipes, 3 links',
      'Café, 1 link',
      'travel, 1 link',
    ])
  })

  it('narrows the list as you search, ignoring case and accents', async () => {
    await renderOverview()

    await fireEvent.changeText(
      screen.getByPlaceholderText('Search your tags'),
      'CAFE'
    )

    expect(rowLabels()).toEqual(['Café, 1 link'])
  })

  it('says so when nothing matches', async () => {
    await renderOverview()

    await fireEvent.changeText(
      screen.getByPlaceholderText('Search your tags'),
      ' #zzz '
    )

    expect(screen.getByText('No tags match “zzz”.')).toBeTruthy()
  })

  it('opens a tag', async () => {
    const onOpen = await renderOverview()

    await fireEvent.press(row('travel'))

    expect(onOpen).toHaveBeenCalledWith('travel')
  })

  it('explains where tags come from when there are none', async () => {
    await renderOverview([link('a', [])])

    expect(
      screen.getByText(
        "No tags yet. Add tags to your links and they'll show up here."
      )
    ).toBeTruthy()
    expect(screen.queryByPlaceholderText('Search your tags')).toBeNull()
  })

  it('deletes the selected tags from every link after confirmation', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const onOpen = await renderOverview()
    await fireEvent(row('recipes'), 'longPress')
    await fireEvent.press(row('travel'))
    expect(screen.getByText('2 selected')).toBeTruthy()
    expect(onOpen).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(alert).toHaveBeenCalledWith(
      'Delete 2 tags?',
      'They will be removed from every link that has them. The links stay in Favs.',
      expect.any(Array)
    )
    await pressAlertButton(alert, 'Delete')

    await waitFor(() => expect(rowLabels()).toEqual(['Café, 1 link']))
    expect(screen.getByText('1 tag')).toBeTruthy()
    expect((await loadLinks()).map(({ id, tags }) => [id, tags])).toEqual([
      ['a', ['Café']],
      ['b', []],
      ['c', []],
    ])
  })

  it('selects all the tags the search shows', async () => {
    await renderOverview()
    await fireEvent.changeText(
      screen.getByPlaceholderText('Search your tags'),
      'r'
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Select' }))

    await fireEvent.press(screen.getByRole('button', { name: 'Select all' }))

    expect(screen.getByText('2 selected')).toBeTruthy()
    expect(row('recipes')).toBeChecked()
    expect(row('travel')).toBeChecked()
    expect(screen.getByRole('button', { name: 'Select none' })).toBeTruthy()
  })

  it('keeps the tags and the selection when deleting fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    await renderOverview()
    await fireEvent(row('travel'), 'longPress')

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith(
        "Couldn't delete the tag. Try again."
      )
    )
    expect(screen.getByText('1 selected')).toBeTruthy()
    expect(rowLabels()).toHaveLength(3)
  })
})
