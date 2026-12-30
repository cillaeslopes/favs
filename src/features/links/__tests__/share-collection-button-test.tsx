import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, Share } from 'react-native'

import { i18n } from '@/i18n'

import { ShareCollectionButton } from '../components/share-collection-button'
import { LinksProvider } from '../hooks/use-links'
import type { SavedLink } from '../types'

const link = (
  id: string,
  collectionIds: string[],
  createdAt: string
): SavedLink => ({
  id,
  title: `Title ${id}`,
  url: `https://example.com/${id}`,
  tags: [],
  collectionIds,
  createdAt,
})

const collection = { id: 'c1', name: 'Recipes to try' }

async function renderButton(links: SavedLink[]) {
  await render(
    <LinksProvider initialLinks={links}>
      <ShareCollectionButton collection={collection} />
    </LinksProvider>
  )
}

const shareButton = () =>
  screen.queryByRole('button', { name: 'Share collection' })

describe('<ShareCollectionButton />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it("shares the collection's links as text, newest first like the screen", async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    })
    await renderButton([
      link('old', ['c1'], '2026-11-20T09:00:00Z'),
      link('other', ['c2'], '2026-11-21T09:00:00Z'),
      link('new', ['c1', 'c2'], '2026-11-22T09:00:00Z'),
    ])

    await fireEvent.press(
      screen.getByRole('button', { name: 'Share collection' })
    )

    expect(share).toHaveBeenCalledWith({
      title: 'Recipes to try',
      message:
        'Recipes to try\n\nTitle new (https://example.com/new)\n' +
        'Title old (https://example.com/old)',
    })
  })

  it('is hidden while the collection has no links', async () => {
    await renderButton([link('other', ['c2'], '2026-11-21T09:00:00Z')])

    expect(shareButton()).toBeNull()
  })

  it('explains when sharing fails', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('no activity'))
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderButton([link('a', ['c1'], '2026-11-20T09:00:00Z')])

    await fireEvent.press(
      screen.getByRole('button', { name: 'Share collection' })
    )

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "Couldn't share the collection. Try again."
      )
    )
  })
})
