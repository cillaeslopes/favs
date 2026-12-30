import { screen } from '@testing-library/react-native'
import { Stack } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import TagScreen from '@/app/tag/[tag]'
import { CollectionsProvider } from '@/features/collections'
import { LinksProvider, type SavedLink } from '@/features/links'
import { i18n } from '@/i18n'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const link = (id: string, title: string, tags: string[]): SavedLink => ({
  id,
  title,
  url: `https://example.com/${id}`,
  tags,
  createdAt: '2026-11-20T09:00:00Z',
})

function Layout() {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={{ collections: [], groups: [] }}>
        <LinksProvider
          initialLinks={[
            link('a', 'Sourdough', ['Weekend Plans']),
            link('b', 'Beach guide', ['travel']),
          ]}
        >
          <Stack />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

async function openAt(url: string) {
  await renderRouter(
    { '_layout': Layout, 'tag/[tag]': TagScreen },
    { initialUrl: url }
  )
}

describe('<TagScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'))

  // The native stack header (with the tag as title) isn't rendered under Jest.
  it('lists the links with the tag, ignoring case, even with spaces in the URL', async () => {
    await openAt('/tag/weekend%20plans')

    expect(
      await screen.findByLabelText(/^Sourdough, example\.com, /)
    ).toBeTruthy()
    expect(screen.queryByLabelText(/^Beach guide, example\.com, /)).toBeNull()
  })

  it('says so when no link has the tag', async () => {
    await openAt('/tag/gone')

    expect(await screen.findByText('No links with this tag.')).toBeTruthy()
  })
})
