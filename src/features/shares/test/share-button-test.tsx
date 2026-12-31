import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, Share, type AlertButton } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { CollectionsProvider } from '@/features/collections'
import { LinksProvider } from '@/features/links'
import { i18n } from '@/i18n'
import { failNextRequest, savedShares, seedApi } from '@/lib/test/fake-api'

import { ShareButton } from '../components/share-button'
import { SharesProvider } from '../hooks/use-shares'
import type { ShareType } from '../types'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

async function renderButton(type: ShareType = 'collection') {
  seedApi()
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={{ collections: [], groups: [] }}>
        <LinksProvider initialLinks={[]}>
          <SharesProvider initialData={{ mine: [], saved: [] }}>
            <ShareButton target={{ type, id: 'x1', name: 'Recipes' }} />
          </SharesProvider>
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

const press = (name: string) =>
  fireEvent.press(screen.getByRole('button', { name }), {
    nativeEvent: { pageX: 300, pageY: 40 },
  })

describe('<ShareButton />', () => {
  let share: jest.SpyInstance
  let alert: jest.SpyInstance

  beforeEach(async () => {
    await i18n.changeLanguage('en')
    share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    })
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
  })
  afterEach(() => jest.restoreAllMocks())

  it('creates the link and opens the share sheet with it', async () => {
    await renderButton()
    await press('Share collection')

    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        title: 'Recipes',
        message:
          'See my collection “Recipes” on Favs:\nhttps://api.example.com/s/token-x1',
      })
    )
    expect(savedShares().mine).toEqual([
      { token: 'token-x1', type: 'collection', targetId: 'x1' },
    ])
  })

  it('shares a group', async () => {
    await renderButton('group')
    await press('Share group')

    await waitFor(() => expect(share).toHaveBeenCalled())
    expect(savedShares().mine).toMatchObject([{ type: 'group' }])
  })

  it('once shared, sends the link again or stops sharing after confirming', async () => {
    await renderButton()
    await press('Share collection')
    await waitFor(() => expect(savedShares().mine).toHaveLength(1))

    await press('Share collection')
    await fireEvent.press(
      await screen.findByRole('menuitem', { name: 'Send link' })
    )
    await waitFor(() => expect(share).toHaveBeenCalledTimes(2))

    await press('Share collection')
    await fireEvent.press(
      await screen.findByRole('menuitem', { name: 'Stop sharing' })
    )
    expect(savedShares().mine).toHaveLength(1)
    const buttons: AlertButton[] = alert.mock.calls.at(-1)[2]
    await buttons.find(({ text }) => text === 'Stop sharing')?.onPress?.()
    await waitFor(() => expect(savedShares().mine).toEqual([]))
  })

  it('explains when the link could not be created', async () => {
    await renderButton()
    failNextRequest()
    await press('Share collection')

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "Couldn't share. Check your connection and try again."
      )
    )
    expect(share).not.toHaveBeenCalled()
  })
})
