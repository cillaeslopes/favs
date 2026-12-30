import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
  useCollections,
} from '@/features/collections'
import { i18n } from '@/i18n'
import { Text } from '@/components/ui'

import { LinkTransferActions } from '../components/link-transfer-actions'
import { LinksProvider, useLinks } from '../hooks/use-links'
import { pickImportFile, shareExportFile } from '../services/links-file'
import type { ExportedLink } from '../services/links-transfer'
import type { SavedLink } from '../types'
import { seedApi } from '@/lib/test/fake-api'

// The device side (files, share sheet, file picker) is native: the tests stand in for it.
jest.mock('../services/links-file', () => ({
  shareExportFile: jest.fn(),
  pickImportFile: jest.fn(),
}))
const share = jest.mocked(shareExportFile)
const pick = jest.mocked(pickImportFile)

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link = (
  id: string,
  title: string,
  collectionIds?: string[]
): SavedLink => ({
  id,
  title,
  url: `https://example.com/${id}`,
  tags: [],
  ...(collectionIds ? { collectionIds } : {}),
  createdAt: `2026-11-${10 + Number(id.slice(1))}T09:00:00.000Z`,
})

const links = [
  link('l1', 'Sourdough', ['c1']),
  link('l2', 'Focaccia', ['c1']),
  link('l3', 'Beach guide'),
]

/** Shows the stored state, to check what an import added. */
function State() {
  const { links: current } = useLinks()
  const { collections } = useCollections()
  return (
    <>
      <Text testID="titles">{current.map(({ title }) => title).join('|')}</Text>
      <Text testID="collections">
        {collections.map(({ name }) => name).join('|')}
      </Text>
    </>
  )
}

async function renderActions(initialLinks: SavedLink[] = links) {
  seedApi({
    links: initialLinks,
    collections: mockCollections,
    groups: mockGroups,
  })
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{ collections: mockCollections, groups: mockGroups }}
      >
        <LinksProvider initialLinks={initialLinks}>
          <LinkTransferActions />
          <State />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

/** The sheet's Export button (the Home one has the same name and comes first). */
function sheetExportButton() {
  const button = screen.getAllByRole('button', { name: 'Export' }).at(-1)
  if (!button) {
    throw new Error('No Export button')
  }
  return button
}

const exported = (): ExportedLink[] =>
  JSON.parse(share.mock.calls.at(-1)?.[0] ?? '[]')

describe('<LinkTransferActions />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  describe('export', () => {
    it('exports the links of a checked collection plus single links, newest first', async () => {
      share.mockResolvedValue()
      await renderActions()

      await fireEvent.press(screen.getByRole('button', { name: 'Export' }))
      expect(screen.getByText('Choose what to export')).toBeTruthy()
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Recipes to try, 2 links' })
      )
      expect(
        screen.getByRole('checkbox', { name: 'Sourdough, example.com' })
      ).toBeChecked()
      expect(screen.getByText('2 links selected')).toBeTruthy()
      // Unchecking one of its links unchecks the collection.
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Focaccia, example.com' })
      )
      expect(
        screen.getByRole('checkbox', { name: 'Recipes to try, 2 links' })
      ).not.toBeChecked()
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Beach guide, example.com' })
      )

      await fireEvent.press(sheetExportButton())

      await waitFor(() => expect(share).toHaveBeenCalled())
      expect(share.mock.calls[0]?.[1]).toMatch(
        /^favs-links-\d{4}-\d{2}-\d{2}\.fav$/
      )
      expect(exported().map(({ title }) => title)).toEqual([
        'Beach guide',
        'Sourdough',
      ])
      expect(exported()[1]?.collections).toEqual([
        {
          name: 'Recipes to try',
          icon: 'utensils',
          color: 'red',
          group: 'Weekend',
        },
      ])
    })

    it('selects everything with Select all, and nothing to start with', async () => {
      share.mockResolvedValue()
      await renderActions()
      await fireEvent.press(screen.getByRole('button', { name: 'Export' }))
      expect(sheetExportButton()).toBeDisabled()

      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Select all' })
      )
      expect(screen.getByText('3 links selected')).toBeTruthy()
      expect(
        screen.getByRole('checkbox', { name: 'Recipes to try, 2 links' })
      ).toBeChecked()
      await fireEvent.press(sheetExportButton())

      await waitFor(() => expect(exported()).toHaveLength(3))
    })

    it("can't export with no links saved", async () => {
      await renderActions([])
      expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
    })

    it('explains when sharing fails', async () => {
      share.mockRejectedValue(new Error('no share sheet'))
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderActions()
      await fireEvent.press(screen.getByRole('button', { name: 'Export' }))
      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Select all' })
      )
      await fireEvent.press(sheetExportButton())

      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          "Couldn't export the links. Try again."
        )
      )
    })
  })

  describe('import', () => {
    it('adds new links, creates their missing collections and skips saved URLs', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      pick.mockResolvedValue(
        JSON.stringify([
          { url: 'https://example.com/l1', title: 'Sourdough again', tags: [] },
          {
            url: 'https://example.com/trip',
            title: 'Road trip',
            tags: ['travel'],
            createdAt: '2026-10-01T00:00:00.000Z',
            collections: [
              { name: 'recipes to try', icon: 'code', color: 'blue' },
              {
                name: 'Trips',
                icon: 'flight',
                color: 'ocean',
                group: 'Weekend',
              },
            ],
          },
        ])
      )
      await renderActions()

      await fireEvent.press(screen.getByRole('button', { name: 'Import' }))

      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          'Import finished',
          'Added 1 link.\n1 link was already saved.'
        )
      )
      expect(screen.getByTestId('titles')).toHaveTextContent(
        'Road trip|Sourdough|Focaccia|Beach guide'
      )
      // "recipes to try" is the existing collection: reused, not created again.
      expect(screen.getByTestId('collections')).toHaveTextContent(
        'Recipes to try|Travel ideas|Reading list|Design inspiration|Dev resources|Trips'
      )
    })

    it("explains a file that isn't an export, and does nothing when cancelled", async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      pick.mockResolvedValueOnce(null)
      await renderActions()
      await fireEvent.press(screen.getByRole('button', { name: 'Import' }))
      expect(alert).not.toHaveBeenCalled()

      pick.mockResolvedValueOnce('{"not": "a list"}')
      await fireEvent.press(screen.getByRole('button', { name: 'Import' }))
      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          "This file doesn't look like a Favs export."
        )
      )
      expect(screen.getByTestId('titles')).toHaveTextContent(
        'Sourdough|Focaccia|Beach guide'
      )
    })
  })
})
