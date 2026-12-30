import { fireEvent, render, screen } from '@testing-library/react-native'
import { Linking } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { AboutFavs } from '../components/about-favs'
import { VersionFooter } from '../components/version-footer'
import { getInstalledVersion } from '../services/installed-version'
import { LATEST_VERSION_URL } from '../services/latest-version'
import type { AppVersion } from '../types'

jest.mock('../services/installed-version', () => ({
  getInstalledVersion: jest.fn(),
}))
const installedVersion = jest.mocked(getInstalledVersion)

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const APK = 'https://expo.dev/artifacts/eas/app.apk'

function mockLatest(body: unknown, status = 200) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(
      async () => new Response(JSON.stringify(body), { status })
    )
}

async function renderAbout(installed: AppVersion) {
  installedVersion.mockReturnValue(installed)
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AboutFavs />
    </SafeAreaProvider>
  )
}

describe('<AboutFavs />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('says the installed version is the latest', async () => {
    const fetch = mockLatest({ version: '1.0.0', build: 3, url: APK })
    await renderAbout({ name: '1.0.0', build: 3 })

    expect(screen.getByText('Version 1.0.0 (3)')).toBeTruthy()
    expect(
      await screen.findByText("You're using the latest version.")
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
    expect(fetch).toHaveBeenCalledWith(LATEST_VERSION_URL, expect.anything())
  })

  it('offers a newer build and opens its download', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    mockLatest({ version: '1.1.0', build: 4, url: APK })
    await renderAbout({ name: '1.0.0', build: 3 })

    expect(await screen.findByText('Download version 1.1.0 (4)')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Download' }))

    expect(openURL).toHaveBeenCalledWith(APK)
  })

  it('shows the published version in Expo Go, where the installed build is unknown', async () => {
    mockLatest({ version: '1.0.0', build: 4, url: APK })
    await renderAbout({ name: '1.0.0', build: null })

    expect(screen.getByText('Version 1.0.0')).toBeTruthy()
    expect(await screen.findByText('Latest version: 1.0.0 (4)')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Download' })).toBeTruthy()
  })

  it.each([
    ['the file is missing', () => mockLatest({ error: 'not found' }, 404)],
    ['the file is malformed', () => mockLatest({ version: '1.0.0' })],
    [
      'there is no connection',
      () =>
        jest
          .spyOn(globalThis, 'fetch')
          .mockRejectedValue(new TypeError('Network error')),
    ],
  ])('assumes the latest version when %s', async (_case, mockFailure) => {
    mockFailure()
    await renderAbout({ name: '1.0.0', build: 3 })

    expect(
      await screen.findByText("You're using the latest version.")
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
  })
})

describe('<VersionFooter />', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('shows the installed version and opens the About page', async () => {
    installedVersion.mockReturnValue({ name: '1.0.0', build: 3 })
    const onPress = jest.fn()
    await render(<VersionFooter onPress={onPress} />)

    await fireEvent.press(
      screen.getByRole('button', { name: 'Favs 1.0.0 (3)' })
    )

    expect(onPress).toHaveBeenCalledTimes(1)
  })
})
