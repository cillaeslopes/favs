import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { Text } from '@/components/ui'
import { useAuth, useSignOut, type AuthState } from '@/features/auth'
import { useCollections } from '@/features/collections'
import { useLinks } from '@/features/links'
import { i18n } from '@/i18n'
import { failNextRequest, seedApi } from '@/lib/test/fake-api'

import { LibraryGate } from '../components/library-gate'
import { uploadLocalData } from '../services/upload-local-data'

jest.mock('@/features/auth', () => ({
  ...jest.requireActual('@/features/auth'),
  AccountView: ({ title }: { title: string }) => {
    const { Text: PlainText } = jest.requireActual('react-native')
    return <PlainText>{title}</PlainText>
  },
  useAuth: jest.fn(),
  useSignOut: jest.fn(),
}))
jest.mock('../services/upload-local-data', () => ({
  uploadLocalData: jest.fn(),
}))
const upload = jest.mocked(uploadLocalData)

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const signedIn: AuthState = {
  status: 'signedIn',
  user: { uid: 'u1', email: 'ana@example.com' },
}
const link = {
  id: 'l1',
  title: 'Bread',
  url: 'https://example.com/bread',
  tags: [],
  createdAt: '2026-11-20T09:00:00.000Z',
}

function App() {
  const { links } = useLinks()
  const { groups } = useCollections()
  return (
    <Text testID="app">
      {[...links.map(({ title }) => title), ...groups.map(g => g.name)].join()}
    </Text>
  )
}

const gate = () => (
  <SafeAreaProvider initialMetrics={metrics}>
    <LibraryGate>
      <App />
    </LibraryGate>
  </SafeAreaProvider>
)

async function renderGate(state: AuthState) {
  jest.mocked(useAuth).mockReturnValue(state)
  return render(gate())
}

describe('<LibraryGate />', () => {
  const signOut = jest.fn(async () => true)

  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
    jest.mocked(useSignOut).mockReturnValue({ signingOut: false, signOut })
    upload.mockResolvedValue(0)
    seedApi({ links: [link], groups: [{ id: 'g1', name: 'Weekend' }] as never })
  })

  it('asks to sign in before anything else', async () => {
    await renderGate({ status: 'signedOut' })

    expect(screen.getByText('Welcome to Favs')).toBeTruthy()
    expect(screen.queryByTestId('app')).toBeNull()
    expect(upload).not.toHaveBeenCalled()
  })

  it("shows the app with the account's data", async () => {
    await renderGate(signedIn)

    expect(await screen.findByTestId('app')).toHaveTextContent('Bread,Weekend')
  })

  it("says when it's moving this phone's links, before loading", async () => {
    let finish: (refused: number) => void = () => {}
    upload.mockImplementation((_uid, onStart) => {
      onStart?.()
      return new Promise(resolve => {
        finish = resolve
      })
    })
    await renderGate(signedIn)

    expect(
      await screen.findByText('Moving the links on this phone to your account…')
    ).toBeTruthy()
    expect(upload).toHaveBeenCalledTimes(1)
    expect(upload).toHaveBeenCalledWith('u1', expect.any(Function))

    await act(async () => finish(0))
    expect(await screen.findByTestId('app')).toBeTruthy()
  })

  it('explains there is no connection, and tries again', async () => {
    failNextRequest()
    await renderGate(signedIn)

    expect(await screen.findByText('No connection')).toBeTruthy()
    expect(screen.queryByTestId('app')).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('app')).toHaveTextContent('Bread,Weekend')
  })

  it('tells an API error apart, and lets the user sign out', async () => {
    failNextRequest(500)
    await renderGate(signedIn)

    expect(await screen.findByText("Couldn't load your links")).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(signOut).toHaveBeenCalled())
  })

  it("loads another account's data when the account changes", async () => {
    const { rerender } = await renderGate(signedIn)
    await screen.findByTestId('app')

    seedApi({ links: [{ ...link, title: 'Other' }] as never })
    jest.mocked(useAuth).mockReturnValue({
      status: 'signedIn',
      user: { uid: 'u2', email: 'bia@example.com' },
    })
    await rerender(gate())

    await waitFor(() =>
      expect(screen.getByTestId('app')).toHaveTextContent('Other')
    )
  })
})
