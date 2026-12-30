import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Keyboard } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { CollectionForm } from '../components/collection-form'
import { CollectionsProvider } from '../hooks/use-collections'
import { loadCollections } from '../services/collections-storage'
import type { Collection } from '../types'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const existing: Collection = {
  id: 'c1',
  name: 'Reading list',
  icon: 'book-open',
  color: 'green',
  createdAt: '2026-11-01T09:00:00Z',
}

async function renderForm(
  onSaved: (collection: Collection) => void = jest.fn(),
  {
    collection,
    others = [],
  }: { collection?: Collection; others?: Collection[] } = {}
) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{
          collections: [existing, ...others],
          groups: [{ id: 'g1', name: 'Weekend' }],
        }}
      >
        <CollectionForm collection={collection} onSaved={onSaved} />
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

const nameField = () => screen.getByLabelText('Name')
const create = () =>
  fireEvent.press(screen.getByRole('button', { name: 'Create collection' }))

describe('<CollectionForm />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('hides the keyboard when creating a collection or a group', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})
    await renderForm()

    await create()
    expect(dismiss).toHaveBeenCalledTimes(1)

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'New group' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))
    expect(dismiss).toHaveBeenCalledTimes(2)
  })

  it('requires a name', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)

    await fireEvent.changeText(nameField(), '   ')
    await create()

    expect(screen.getByText('Add a name to create the collection')).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()

    await fireEvent.changeText(nameField(), 'Recipes')
    expect(screen.queryByText('Add a name to create the collection')).toBeNull()
  })

  it('starts with the folder icon and purple, and previews the name', async () => {
    await renderForm()

    expect(screen.getByRole('radio', { name: 'Folder' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Purple' })).toBeChecked()
    expect(screen.getByText('New collection')).toBeTruthy()

    await fireEvent.changeText(nameField(), 'Recipes')
    expect(screen.getByText('Recipes')).toBeTruthy()
  })

  it("doesn't allow a name another collection already uses", async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)

    await fireEvent.changeText(nameField(), '  READING list ')
    await create()

    expect(
      screen.getByText("There's already a collection called “READING list”.")
    ).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()
    expect(await loadCollections()).toEqual({ collections: [], groups: [] })

    await fireEvent.changeText(nameField(), 'Reading list 2')
    expect(screen.queryByText(/already a collection/)).toBeNull()
    await create()
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
  })

  it('creates the collection with the chosen name, icon and color', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)

    await fireEvent.changeText(nameField(), '  Recipes to try ')
    // Food isn't among the main icons: search for it (by its translated name).
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'food')
    await fireEvent.press(screen.getByRole('radio', { name: 'Food' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Green' }))
    // Back to the main icons: the chosen one is shown first.
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getByRole('radio', { name: 'Food' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Folder' })).not.toBeChecked()
    await create()

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    const saved: Collection = onSaved.mock.calls[0][0]
    expect(saved).toEqual(
      expect.objectContaining({
        name: 'Recipes to try',
        icon: 'utensils',
        color: 'green',
      })
    )
    expect(saved).not.toHaveProperty('groupId')
    expect((await loadCollections()).collections).toEqual([existing, saved])
  })

  it('puts the collection in an existing group', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await fireEvent.changeText(nameField(), 'Recipes')

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    expect(screen.getByRole('radio', { name: 'No group' })).toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'Weekend' }))

    expect(screen.getByText('In Weekend')).toBeTruthy()
    await create()
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ groupId: 'g1' })
      )
    )
  })

  it('creates a group by name and puts the collection in it', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await fireEvent.changeText(nameField(), 'Recipes')

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'New group' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))
    expect(screen.getByText('Add a name to create the group')).toBeTruthy()

    await fireEvent.changeText(screen.getByLabelText('Group name'), 'Cooking')
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))

    expect(await screen.findByText('In Cooking')).toBeTruthy()
    const { groups } = await loadCollections()
    expect(groups.map(group => group.name)).toEqual(['Weekend', 'Cooking'])

    await create()
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ groupId: groups[1].id })
      )
    )
  })

  it('picks the existing group when "creating" one with the same name', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await fireEvent.changeText(nameField(), 'Recipes')

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'New group' }))
    await fireEvent.changeText(screen.getByLabelText('Group name'), ' weekend ')
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))

    expect(await screen.findByText('In Weekend')).toBeTruthy()
    expect((await loadCollections()).groups).toEqual([])
    await create()
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ groupId: 'g1' })
      )
    )
    expect((await loadCollections()).groups).toEqual([
      { id: 'g1', name: 'Weekend' },
    ])
  })

  it('can take the collection out of a group', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await fireEvent.changeText(nameField(), 'Recipes')
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    await fireEvent.press(screen.getByRole('radio', { name: 'Weekend' }))

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    expect(screen.getByRole('radio', { name: 'Weekend' })).toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'No group' }))

    expect(screen.queryByText('In Weekend')).toBeNull()
  })

  it('explains when creating fails and keeps the form', async () => {
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await fireEvent.changeText(nameField(), 'Recipes')

    await create()

    expect(
      await screen.findByText("Couldn't create the collection. Try again.")
    ).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()
    expect(nameField().props.value).toBe('Recipes')
  })

  it('explains when creating a group fails and stays on the name field', async () => {
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    await renderForm()
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to a group' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'New group' }))

    await fireEvent.changeText(screen.getByLabelText('Group name'), 'Cooking')
    await fireEvent.press(screen.getByRole('button', { name: 'Create group' }))

    expect(
      await screen.findByText("Couldn't create the group. Try again.")
    ).toBeTruthy()
    expect(screen.getByLabelText('Group name').props.value).toBe('Cooking')
  })
})

describe('<CollectionForm /> editing', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  const grouped: Collection = { ...existing, groupId: 'g1' }
  const save = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Save changes' }))

  it("starts with the collection's name, icon, color and group", async () => {
    await renderForm(jest.fn(), { collection: grouped })

    expect(nameField().props.value).toBe('Reading list')
    expect(screen.getByRole('radio', { name: 'Reading' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Green' })).toBeChecked()
    expect(screen.getByText('In Weekend')).toBeTruthy()
  })

  it('saves the changes over the collection', async () => {
    const onSaved = jest.fn()
    await renderForm(onSaved, { collection: grouped })

    await fireEvent.changeText(nameField(), 'Books to read')
    await fireEvent.press(screen.getByRole('radio', { name: 'Star' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Navy' }))
    await save()

    const expected = {
      ...grouped,
      name: 'Books to read',
      icon: 'star',
      color: 'navy',
    }
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected))
    expect((await loadCollections()).collections).toEqual([expected])
  })

  it('keeps its own name, but not the name of another collection', async () => {
    const onSaved = jest.fn()
    const other: Collection = { ...existing, id: 'c2', name: 'Recipes' }
    await renderForm(onSaved, { collection: existing, others: [other] })

    await fireEvent.changeText(nameField(), 'recipes')
    await save()
    expect(
      screen.getByText("There's already a collection called “recipes”.")
    ).toBeTruthy()

    await fireEvent.changeText(nameField(), 'READING LIST')
    await save()
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'READING LIST' })
      )
    )
  })

  it('requires a name', async () => {
    await renderForm(jest.fn(), { collection: existing })

    await fireEvent.changeText(nameField(), '  ')
    await save()

    expect(screen.getByText('Add a name to save the collection')).toBeTruthy()
  })

  it('explains when saving fails and keeps the form', async () => {
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    const onSaved = jest.fn()
    await renderForm(onSaved, { collection: existing })

    await fireEvent.changeText(nameField(), 'Books')
    await save()

    expect(
      await screen.findByText("Couldn't save the collection. Try again.")
    ).toBeTruthy()
    expect(nameField().props.value).toBe('Books')
    expect(onSaved).not.toHaveBeenCalled()
  })
})
