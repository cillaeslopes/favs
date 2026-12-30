import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, type AlertButton } from 'react-native'

import { i18n } from '@/i18n'

import { DeleteCollectionButton } from '../components/delete-collection-button'
import { CollectionsProvider } from '../hooks/use-collections'
import { mockCollections, mockGroups } from '../mock-data'
import { loadCollections } from '../services/collections-storage'

const recipes = { id: 'c1', name: 'Recipes to try' }

async function renderButton(onDeleted = jest.fn()) {
  await render(
    <CollectionsProvider
      initialData={{ collections: mockCollections, groups: mockGroups }}
    >
      <DeleteCollectionButton collection={recipes} onDeleted={onDeleted} />
    </CollectionsProvider>
  )
  return onDeleted
}

async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)?.[2] ?? []
  await buttons.find(button => button.text === text)?.onPress?.()
}

describe('<DeleteCollectionButton />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('asks first, naming the collection and saying its links stay', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderButton()

    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete collection' })
    )

    expect(alert).toHaveBeenCalledWith(
      'Delete “Recipes to try”?',
      'Its links stay in Favs.',
      expect.any(Array)
    )
  })

  it('deletes it on confirm, then lets the screen move on', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const onDeleted = await renderButton()

    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete collection' })
    )
    await pressAlertButton(alert, 'Delete')

    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith('c1'))
    const { collections } = await loadCollections()
    expect(collections.map(({ id }) => id)).not.toContain('c1')
    expect(collections).toHaveLength(mockCollections.length - 1)
  })

  it('keeps it when cancelled', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const onDeleted = await renderButton()

    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete collection' })
    )
    await pressAlertButton(alert, 'Cancel')

    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('explains when deleting fails, and stays', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    const onDeleted = await renderButton()

    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete collection' })
    )
    await pressAlertButton(alert, 'Delete')

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith(
        "Couldn't delete the collection. Try again."
      )
    )
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
