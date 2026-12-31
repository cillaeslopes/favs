import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Stack } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { useState } from 'react'
import { Alert, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import CollectionsScreen from '@/app/(tabs)/collections'
import CollectionScreen from '@/app/collection/[id]'
import GroupScreen from '@/app/group/[id]'
import SharedScreen from '@/app/s/[token]'
import { CollectionsProvider } from '@/features/collections'
import { LinksProvider } from '@/features/links'
import { SharesProvider } from '@/features/shares'
import { i18n } from '@/i18n'
import {
  apiRequest,
  failNextRequest,
  savedCollections,
  savedLinks,
  savedShares,
  seedApi,
} from '@/lib/test/fake-api'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link = (id: string, collectionIds: string[]) => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags: ['tag'],
  collectionIds,
  createdAt: '2026-11-20T09:00:00Z',
})
const collection = (id: string, name: string) => ({
  id,
  name,
  icon: 'utensils',
  color: 'red',
  createdAt: '2026-11-20T09:00:00Z',
})

const foreign = {
  one: {
    type: 'collection',
    name: 'Recipes',
    collections: [collection('f1', 'Recipes')],
    links: [link('Bread', ['f1'])],
  },
  many: {
    type: 'group',
    name: 'Weekend',
    collections: [collection('f1', 'Recipes'), collection('f2', 'Trips')],
    links: [link('Bread', ['f1', 'f2']), link('Beach', ['f2'])],
  },
}

let letIn: () => void = () => {}

/** Like the app's: no screens until the account's data has loaded. */
function Layout() {
  const [ready, setReady] = useState(false)
  letIn = () => setReady(true)
  if (!ready) {
    return <Text>Sign in</Text>
  }
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={{ collections: [], groups: [] }}>
        <LinksProvider initialLinks={[]}>
          <SharesProvider initialData={{ mine: [], saved: [] }}>
            <Stack />
          </SharesProvider>
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

async function open(url: string) {
  await renderRouter(
    {
      '_layout': {
        default: Layout,
        unstable_settings: { anchor: 'collections' },
      },
      'collections': CollectionsScreen,
      'collection/[id]': CollectionScreen,
      'group/[id]': GroupScreen,
      's/[token]': SharedScreen,
    },
    { initialUrl: url }
  )
  expect(screen.getByText('Sign in')).toBeTruthy()
  await act(async () => letIn())
}

const press = (name: string) =>
  fireEvent.press(screen.getByRole('button', { name }))

describe('<SharedScreen />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    seedApi({ foreign })
    jest.spyOn(Alert, 'alert').mockImplementation(() => {})
  })
  afterEach(() => jest.restoreAllMocks())

  it('opens the link after signing in, to view only', async () => {
    await open('/s/one')

    expect(await screen.findByLabelText(/^Bread, example\.com/)).toBeTruthy()
    expect(screen.getByText('1 link · View only')).toBeTruthy()
    await press('More actions for Bread')
    expect(screen.getByRole('menuitem', { name: 'Copy link' })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull()
  })

  it("shows a group's links under each of its collections", async () => {
    await open('/s/many')

    expect(await screen.findByRole('header', { name: 'Recipes' })).toBeTruthy()
    expect(screen.getByRole('header', { name: 'Trips' })).toBeTruthy()
    expect(screen.getAllByLabelText(/^Bread, /)).toHaveLength(2)
    expect(screen.getByText('2 links · View only')).toBeTruthy()
  })

  it('saves it to view, listed in Collections, and removes it', async () => {
    await open('/s/one')
    await screen.findByLabelText(/^Bread, /)

    await press('Save to view')
    expect(
      await screen.findByRole('button', { name: 'Remove from my list' })
    ).toBeTruthy()
    expect(savedShares().savedTokens).toEqual(['one'])
    expect(savedLinks()).toEqual([])
    expect(
      screen.getByLabelText('Recipes, 1 link', { includeHiddenElements: true })
    ).toBeTruthy()

    await press('Remove from my list')
    expect(
      await screen.findByRole('button', { name: 'Save to view' })
    ).toBeTruthy()
    expect(savedShares().savedTokens).toEqual([])
  })

  it('copies a collection and opens the copy', async () => {
    await open('/s/one')
    await screen.findByLabelText(/^Bread, /)
    await press('Make a copy')

    await waitFor(() =>
      expect(screen).toHavePathname(
        `/collection/${savedCollections().collections[0]?.id}`
      )
    )
    expect(await screen.findByLabelText(/^Bread, /)).toBeTruthy()
    expect(savedLinks()).toMatchObject([{ title: 'Bread', tags: ['tag'] }])
  })

  it('copies a group and opens the copy', async () => {
    await open('/s/many')
    await screen.findAllByLabelText(/^Bread, /)
    await press('Make a copy')

    await waitFor(() =>
      expect(screen).toHavePathname(
        `/group/${savedCollections().groups[0]?.id}`
      )
    )
    expect(await screen.findByLabelText(/^Beach, /)).toBeTruthy()
    expect(savedCollections().collections).toHaveLength(2)
  })

  it('explains when an action fails, and stays', async () => {
    await open('/s/one')
    await screen.findByLabelText(/^Bread, /)
    failNextRequest()
    await press('Make a copy')

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        "Couldn't make the copy. Try again."
      )
    )
    expect(screen).toHavePathname('/s/one')
  })

  it("opens the user's own collection instead of a read-only view", async () => {
    await apiRequest('POST', '/shares', { type: 'collection', targetId: 'c9' })
    await open('/s/token-c9')

    await waitFor(() => expect(screen).toHavePathname('/collection/c9'))
  })

  it('says so when it is no longer shared', async () => {
    await open('/s/gone')

    expect(
      await screen.findByText('This link is no longer available')
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('tries again after a failed request', async () => {
    failNextRequest()
    await open('/s/one')

    expect(await screen.findByText("Couldn't open the link")).toBeTruthy()
    await press('Try again')
    expect(await screen.findByLabelText(/^Bread, /)).toBeTruthy()
  })
})
