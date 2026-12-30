import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { CollectionsOverview } from '../components/collections-overview'
import { CollectionsProvider } from '../hooks/use-collections'
import { mockCollections, mockGroups } from '../mock-data'
import type { Collection, CollectionGroup } from '../types'
import { failNextRequest, savedCollections, seedApi } from '@/lib/test/fake-api'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

async function renderOverview(
  collections: Collection[] = mockCollections,
  groups: CollectionGroup[] = mockGroups
) {
  const onOpen = jest.fn()
  const onOpenGroup = jest.fn()
  const onCreate = jest.fn()
  const onDeleted = jest.fn().mockResolvedValue(undefined)
  seedApi({ collections, groups })
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={{ collections, groups }}>
        <CollectionsOverview
          title="Collections"
          linkCounts={new Map([['c1', 3]])}
          onOpen={onOpen}
          onOpenGroup={onOpenGroup}
          onCreate={onCreate}
          onDeleted={onDeleted}
        />
      </CollectionsProvider>
    </SafeAreaProvider>
  )
  return { onOpen, onOpenGroup, onCreate, onDeleted }
}

/** Collection rows (buttons, or checkboxes while selecting), by accessibility label. */
const rowLabels = () =>
  screen
    .getAllByLabelText(/links?$/)
    .map(row => row.props.accessibilityLabel as string)
    .filter(label => label.includes(', '))

const row = (name: string) => screen.getByLabelText(new RegExp(`^${name}, `))

async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)[2]
  await buttons.find(button => button.text === text)?.onPress?.()
}

describe('<CollectionsOverview />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('shows a section per group, then the other collections, with link counts', async () => {
    await renderOverview()

    expect(
      screen.getAllByRole('header').map(header => header.props.children)
    ).toEqual(['Collections', 'Weekend', 'Other collections'])
    expect(rowLabels()).toEqual([
      'Recipes to try, 3 links',
      'Travel ideas, No links',
      'Design inspiration, No links',
      'Dev resources, No links',
      'Reading list, No links',
    ])
    expect(screen.getByText('5 collections')).toBeTruthy()
  })

  it('shows no group headers when no collection is in a group', async () => {
    await renderOverview(
      mockCollections.map(({ groupId: _group, ...collection }) => collection),
      []
    )

    expect(screen.getAllByRole('header')).toHaveLength(1)
    expect(rowLabels()).toHaveLength(5)
  })

  it('opens a collection', async () => {
    const { onOpen } = await renderOverview()

    await fireEvent.press(row('Reading list'))

    expect(onOpen).toHaveBeenCalledWith(mockCollections[2])
  })

  it('opens a group from its name, but not while selecting', async () => {
    const { onOpenGroup } = await renderOverview()

    await fireEvent.press(screen.getByRole('button', { name: 'Weekend' }))
    expect(onOpenGroup).toHaveBeenCalledWith(mockGroups[0])

    await fireEvent(row('Reading list'), 'longPress')
    await fireEvent.press(screen.getByRole('button', { name: 'Weekend' }))
    expect(onOpenGroup).toHaveBeenCalledTimes(1)
  })

  it('creates a collection from the + button', async () => {
    const { onCreate } = await renderOverview()

    await fireEvent.press(
      screen.getByRole('button', { name: 'New collection' })
    )

    expect(onCreate).toHaveBeenCalled()
  })

  it('offers to create the first collection', async () => {
    const { onCreate } = await renderOverview([], [])

    expect(
      screen.getByText('No collections yet. Create one to organize your links.')
    ).toBeTruthy()
    await fireEvent.press(
      screen.getByRole('button', { name: 'New collection' })
    )

    expect(onCreate).toHaveBeenCalled()
  })

  it('starts selecting with a long press, then toggles rows instead of opening them', async () => {
    const { onOpen } = await renderOverview()

    await fireEvent(row('Reading list'), 'longPress')
    await fireEvent.press(row('Travel ideas'))

    expect(screen.getByText('2 selected')).toBeTruthy()
    expect(row('Reading list')).toBeChecked()
    expect(row('Travel ideas')).toBeChecked()
    expect(onOpen).not.toHaveBeenCalled()
    // The + button gives way to the selection's actions.
    expect(screen.queryByRole('button', { name: 'New collection' })).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Select all' }))
    expect(screen.getByText('5 selected')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('5 collections')).toBeTruthy()
  })

  it('moves the selected collections into a group', async () => {
    await renderOverview()
    await fireEvent(row('Reading list'), 'longPress')
    await fireEvent.press(row('Dev resources'))

    await fireEvent.press(screen.getByRole('button', { name: 'Move to group' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Weekend' }))

    await waitFor(() => expect(screen.getByText('5 collections')).toBeTruthy())
    const stored = savedCollections()
    expect(
      stored.collections
        .filter(({ groupId }) => groupId === 'g1')
        .map(({ id }) => id)
    ).toEqual(['c1', 'c2', 'c3', 'c5'])
    expect(rowLabels()).toEqual([
      'Dev resources, No links',
      'Reading list, No links',
      'Recipes to try, 3 links',
      'Travel ideas, No links',
      'Design inspiration, No links',
    ])
  })

  it("checks the selection's group, or none when they're in different groups", async () => {
    await renderOverview()
    await fireEvent(row('Recipes to try'), 'longPress')
    await fireEvent.press(row('Travel ideas'))
    await fireEvent.press(screen.getByRole('button', { name: 'Move to group' }))
    expect(screen.getByRole('radio', { name: 'Weekend' })).toBeChecked()
    // The backdrop closes the sheet (hidden from accessibility behind the modal panel).
    await fireEvent.press(
      screen.getByLabelText('Close', { includeHiddenElements: true })
    )

    await fireEvent.press(row('Reading list'))
    await fireEvent.press(screen.getByRole('button', { name: 'Move to group' }))
    expect(screen.getByRole('radio', { name: 'Weekend' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'No group' })).not.toBeChecked()
  })

  it('moves the selected collections into a group created from the picker', async () => {
    await renderOverview()
    await fireEvent(row('Reading list'), 'longPress')

    await fireEvent.press(screen.getByRole('button', { name: 'Move to group' }))
    await fireEvent.press(screen.getByRole('button', { name: 'New group' }))
    await fireEvent.changeText(screen.getByLabelText('Group name'), 'Books')
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))

    await waitFor(() =>
      expect(
        screen.getAllByRole('header').map(header => header.props.children)
      ).toEqual(['Collections', 'Books', 'Weekend', 'Other collections'])
    )
    const stored = savedCollections()
    const books = stored.groups.find(({ name }) => name === 'Books')
    expect(stored.collections.find(({ id }) => id === 'c3')?.groupId).toBe(
      books?.id
    )
  })

  it('deletes the selected collections after confirmation, then tells the screen', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const { onDeleted } = await renderOverview()
    await fireEvent(row('Reading list'), 'longPress')
    await fireEvent.press(row('Travel ideas'))

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(alert).toHaveBeenCalledWith(
      'Delete 2 collections?',
      'Their links stay in Favs.',
      expect.any(Array)
    )
    await pressAlertButton(alert, 'Delete')

    await waitFor(() => expect(screen.getByText('3 collections')).toBeTruthy())
    expect(onDeleted).toHaveBeenCalledWith(['c3', 'c2'])
    expect(savedCollections().collections.map(({ id }) => id)).toEqual([
      'c1',
      'c4',
      'c5',
    ])
  })

  it('keeps the collections and the selection when deleting fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    failNextRequest()
    const { onDeleted } = await renderOverview()
    await fireEvent(row('Reading list'), 'longPress')

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith(
        "Couldn't delete the collection. Try again."
      )
    )
    expect(screen.getByText('1 selected')).toBeTruthy()
    expect(rowLabels()).toHaveLength(5)
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
