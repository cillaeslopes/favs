import { fireEvent, render, screen } from '@testing-library/react-native'
import { Alert, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { i18n } from '@/i18n'
import { savedLinks, seedApi } from '@/lib/test/fake-api'

import { AllLinks } from '../components/all-links'
import { LinksProvider } from '../hooks/use-links'
import type { SavedLink } from '../types'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link = (
  id: string,
  tags: string[],
  collectionIds: string[]
): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags,
  collectionIds,
  createdAt: '2026-11-01T00:00:00Z',
})

// c1 and c2 are in the group g1; c3 has no group.
const links = [
  link('Bread', ['Recipes', 'Baking'], ['c1', 'c2']),
  link('Soup', ['Recipes', 'Quick'], ['c1']),
  link('Beach', ['Summer', 'Quick'], ['c2']),
  link('Novel', ['Books'], ['c3']),
]

async function renderList(
  scope: { collectionId?: string; groupId?: string; tag?: string },
  initialLinks = links
) {
  const collections = { collections: mockCollections, groups: mockGroups }
  seedApi({ links: initialLinks, ...collections })
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={collections}>
        <LinksProvider initialLinks={initialLinks}>
          <AllLinks onEdit={jest.fn()} {...scope} />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

const titles = () =>
  screen
    .queryAllByLabelText(/, example\.com, /)
    .map(card => (card.props.accessibilityLabel as string).split(',')[0])
    .sort()

const filters = () =>
  screen
    .queryAllByLabelText(/^Filter by /)
    .map(chip =>
      (chip.props.accessibilityLabel as string).replace('Filter by ', '')
    )

const chip = (tag: string) =>
  screen.getByRole('checkbox', { name: `Filter by ${tag}` })

describe('filtering links by tag', () => {
  beforeEach(() => i18n.changeLanguage('en'))
  afterEach(() => jest.restoreAllMocks())

  it("offers only the collection's tags and narrows with each one", async () => {
    await renderList({ collectionId: 'c1' })
    expect(filters()).toEqual(['Recipes', 'Baking', 'Quick'])

    await fireEvent.press(chip('Recipes'))
    expect(titles()).toEqual(['Bread', 'Soup'])

    await fireEvent.press(chip('Quick'))
    expect(titles()).toEqual(['Soup'])
    expect(screen.getByText('1 link')).toBeTruthy()
    expect(chip('Quick')).toBeChecked()
    expect(filters()).toEqual(['Recipes', 'Quick'])
  })

  it('takes a tag off, or all of them with Clear filter', async () => {
    await renderList({ collectionId: 'c1' })
    await fireEvent.press(chip('Quick'))
    await fireEvent.press(chip('Quick'))
    expect(titles()).toEqual(['Bread', 'Soup'])

    await fireEvent.press(chip('Baking'))
    await fireEvent.press(screen.getByRole('button', { name: 'Clear filter' }))
    expect(titles()).toEqual(['Bread', 'Soup'])
    expect(screen.queryByRole('button', { name: 'Clear filter' })).toBeNull()
  })

  it("lists the links of a group's collections, each once, and filters them", async () => {
    await renderList({ groupId: 'g1' })
    expect(titles()).toEqual(['Beach', 'Bread', 'Soup'])
    expect(filters()).not.toContain('Books')

    await fireEvent.press(chip('Quick'))
    expect(titles()).toEqual(['Beach', 'Soup'])
  })

  it('selects and deletes only the links shown, with the filter locked', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderList({ collectionId: 'c1' })
    await fireEvent.press(chip('Quick'))
    await fireEvent.press(screen.getByRole('button', { name: 'Select' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Select all' }))

    expect(chip('Quick')).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    const buttons: AlertButton[] = alert.mock.calls.at(-1)?.[2] ?? []
    await buttons.find(button => button.text === 'Delete')?.onPress?.()

    // The last link with the chosen tag is gone, so that tag stops filtering.
    expect(await screen.findByLabelText(/^Bread, example\.com, /)).toBeTruthy()
    expect(savedLinks().map(({ id }) => id)).toEqual([
      'Bread',
      'Beach',
      'Novel',
    ])
  })

  it('says so when no link is left with all the chosen tags', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderList({ collectionId: 'c1' }, [
      link('Both', ['A', 'B'], ['c1']),
      link('Only A', ['A'], ['c1']),
      link('Only B', ['B'], ['c1']),
    ])
    await fireEvent.press(chip('A'))
    await fireEvent.press(chip('B'))
    await fireEvent(screen.getByLabelText(/^Both, /), 'longPress')
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    const buttons: AlertButton[] = alert.mock.calls.at(-1)?.[2] ?? []
    await buttons.find(button => button.text === 'Delete')?.onPress?.()

    expect(
      await screen.findByText('No links with all these tags.')
    ).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Clear filter' }))
    expect(titles()).toEqual(['Only A', 'Only B'])
  })

  it('has no filter without tags, nor on a tag page', async () => {
    await renderList({ collectionId: 'c1' }, [link('Plain', [], ['c1'])])
    expect(filters()).toEqual([])
    await screen.unmount()

    await renderList({ tag: 'Quick' })
    expect(titles()).toEqual(['Beach', 'Soup'])
    expect(filters()).toEqual([])
  })

  it('says so when a group has no links', async () => {
    await renderList({ groupId: 'g1' }, [link('Novel', ['Books'], ['c3'])])

    expect(screen.getByText('No links in this group yet.')).toBeTruthy()
  })
})
