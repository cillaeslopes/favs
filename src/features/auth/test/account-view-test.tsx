import { fireEvent, render, screen } from '@testing-library/react-native'
import { Alert } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { AccountView } from '../components/account-view'
import { AuthProvider } from '../hooks/use-auth'
import {
  deleteAccount,
  isAuthAvailable,
  sendPasswordReset,
  signIn,
  signOut,
  signUp,
  subscribeToAuth,
} from '../services/auth'
import { AuthError } from '../services/auth-errors'
import type { AuthUser } from '../types'

jest.mock('../services/auth', () => ({
  deleteAccount: jest.fn(),
  isAuthAvailable: jest.fn(),
  sendPasswordReset: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn(),
  signUp: jest.fn(),
  subscribeToAuth: jest.fn(),
}))

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const ana: AuthUser = { uid: 'u1', email: 'ana@example.com' }

let emitSession: (user: AuthUser | null) => void = () => {}

/** Renders the screen with this session: an account, null (signed out) or none yet (loading). */
async function renderAccount(session?: AuthUser | null) {
  jest.mocked(subscribeToAuth).mockImplementation(listener => {
    emitSession = listener
    if (session !== undefined) {
      listener(session)
    }
    return () => {}
  })
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AuthProvider>
        <AccountView title="Account" />
      </AuthProvider>
    </SafeAreaProvider>
  )
}

async function fillIn(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('Email'), email)
  await fireEvent.changeText(screen.getByLabelText('Password'), password)
}

describe('<AccountView />', () => {
  beforeEach(async () => {
    jest.mocked(isAuthAvailable).mockReturnValue(true)
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('says accounts are unavailable without a Firebase config', async () => {
    jest.mocked(isAuthAvailable).mockReturnValue(false)
    await renderAccount()

    expect(
      screen.getByText("Accounts aren't available in this version of Favs.")
    ).toBeTruthy()
    expect(screen.queryByLabelText('Email')).toBeNull()
  })

  it('waits for the saved session before showing anything else', async () => {
    await renderAccount()

    expect(screen.getByText('Checking your account…')).toBeTruthy()
    expect(screen.queryByLabelText('Email')).toBeNull()
  })

  describe('signed out', () => {
    it('signs in with the typed email and password', async () => {
      jest.mocked(signIn).mockResolvedValue(ana)
      await renderAccount(null)

      expect(screen.getByRole('header', { name: 'Sign in' })).toBeTruthy()
      await fillIn('ana@example.com', 'secret')
      await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }))

      expect(signIn).toHaveBeenCalledWith('ana@example.com', 'secret')
    })

    it('checks the fields before sending anything', async () => {
      await renderAccount(null)

      await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }))
      expect(screen.getByText('Enter your email.')).toBeTruthy()
      expect(screen.getByText('Enter your password.')).toBeTruthy()

      await fillIn('ana@', '123')
      await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }))
      expect(
        screen.getByText("This doesn't look like an email address.")
      ).toBeTruthy()
      expect(screen.getByText('Use at least 6 characters.')).toBeTruthy()
      expect(signIn).not.toHaveBeenCalled()
    })

    it('says why signing in failed and keeps what was typed', async () => {
      jest.mocked(signIn).mockRejectedValue(new AuthError('invalidCredentials'))
      await renderAccount(null)

      await fillIn('ana@example.com', 'wrong!')
      await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }))

      expect(screen.getByText('Wrong email or password.')).toBeTruthy()
      expect(screen.getByLabelText('Email').props.value).toBe('ana@example.com')

      // Editing a field means a new attempt: the old error goes away.
      await fireEvent.changeText(screen.getByLabelText('Password'), 'secret')
      expect(screen.queryByText('Wrong email or password.')).toBeNull()
    })

    it('creates an account after switching to sign up', async () => {
      jest.mocked(signUp).mockRejectedValue(new AuthError('emailInUse'))
      await renderAccount(null)

      await fireEvent.press(
        screen.getByRole('button', { name: 'New here? Create an account' })
      )
      expect(
        screen.getByRole('header', { name: 'Create an account' })
      ).toBeTruthy()
      expect(
        screen.queryByRole('button', { name: 'Forgot your password?' })
      ).toBeNull()

      await fillIn('ana@example.com', 'secret')
      await fireEvent.press(
        screen.getByRole('button', { name: 'Create account' })
      )

      expect(signUp).toHaveBeenCalledWith('ana@example.com', 'secret')
      expect(
        screen.getByText(
          "There's already an account with this email. Sign in instead."
        )
      ).toBeTruthy()

      await fireEvent.press(
        screen.getByRole('button', { name: 'Already have an account? Sign in' })
      )
      expect(screen.getByRole('header', { name: 'Sign in' })).toBeTruthy()
      expect(screen.queryByText(/already an account/)).toBeNull()
    })

    it('sends a password reset link to the typed email, in the app language', async () => {
      jest.mocked(sendPasswordReset).mockResolvedValue()
      await renderAccount(null)

      await fireEvent.press(
        screen.getByRole('button', { name: 'Forgot your password?' })
      )
      expect(screen.getByText('Enter your email.')).toBeTruthy()
      expect(sendPasswordReset).not.toHaveBeenCalled()

      await fireEvent.changeText(
        screen.getByLabelText('Email'),
        ' ana@example.com '
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'Forgot your password?' })
      )

      expect(sendPasswordReset).toHaveBeenCalledWith(' ana@example.com ', 'en')
      expect(
        screen.getByText(
          "If there's an account for ana@example.com, we've sent it a link to choose a new password."
        )
      ).toBeTruthy()
    })

    it('speaks Portuguese', async () => {
      await i18n.changeLanguage('pt-BR')
      await renderAccount(null)

      await fireEvent.changeText(screen.getByLabelText('Senha'), '123')
      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }))

      expect(screen.getByText('Use pelo menos 6 caracteres.')).toBeTruthy()
    })
  })

  describe('signed in', () => {
    it('shows the account and signs out', async () => {
      jest.mocked(signOut).mockResolvedValue()
      await renderAccount(ana)

      expect(screen.getByText('Signed in as ana@example.com')).toBeTruthy()
      expect(
        screen.getByText(
          'Your links and collections are still saved only on this phone.'
        )
      ).toBeTruthy()
      await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }))

      expect(signOut).toHaveBeenCalled()
    })

    it('tells the user when signing out fails', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      jest.mocked(signOut).mockRejectedValue(new AuthError('network'))
      await renderAccount(ana)

      await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }))

      expect(alert).toHaveBeenCalledWith("Couldn't sign out. Try again.")
    })
  })

  describe('deleting the account', () => {
    async function openDeletion() {
      await renderAccount(ana)
      await fireEvent.press(
        screen.getByRole('button', { name: 'Delete account' })
      )
    }

    it('asks for the password, deletes the account and ends signed out', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      jest
        .mocked(deleteAccount)
        .mockImplementation(async () => emitSession(null))
      await openDeletion()

      expect(
        screen.getByRole('header', { name: 'Delete your account' })
      ).toBeTruthy()
      expect(
        screen.getByText(/Links and collections saved on this phone stay here/)
      ).toBeTruthy()
      await fireEvent.changeText(screen.getByLabelText('Password'), 'secret')
      await fireEvent.press(
        screen.getByRole('button', { name: 'Delete my account' })
      )

      expect(deleteAccount).toHaveBeenCalledWith('secret')
      expect(alert).toHaveBeenCalledWith('Your account was deleted.')
      expect(screen.getByRole('header', { name: 'Sign in' })).toBeTruthy()
    })

    it("doesn't send an empty password", async () => {
      await openDeletion()

      await fireEvent.press(
        screen.getByRole('button', { name: 'Delete my account' })
      )

      expect(screen.getByText('Enter your password to confirm.')).toBeTruthy()
      expect(deleteAccount).not.toHaveBeenCalled()
    })

    it('says why it failed and stays signed in', async () => {
      jest
        .mocked(deleteAccount)
        .mockRejectedValue(new AuthError('invalidCredentials'))
      await openDeletion()

      await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong!')
      await fireEvent.press(
        screen.getByRole('button', { name: 'Delete my account' })
      )

      expect(screen.getByText('Wrong email or password.')).toBeTruthy()
      expect(screen.getByText('Signed in as ana@example.com')).toBeTruthy()
    })

    it('can be cancelled', async () => {
      await openDeletion()

      await fireEvent.changeText(screen.getByLabelText('Password'), 'secret')
      await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }))

      expect(screen.queryByLabelText('Password')).toBeNull()
      expect(deleteAccount).not.toHaveBeenCalled()
      // Opening it again starts from an empty password.
      await fireEvent.press(
        screen.getByRole('button', { name: 'Delete account' })
      )
      expect(screen.getByLabelText('Password').props.value).toBe('')
    })
  })
})
