import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth'

import { getFirebaseAuth } from '@/lib/firebase'
import { apiRequest, failNextRequest } from '@/lib/test/fake-api'

import {
  deleteAccount,
  isAuthAvailable,
  sendPasswordReset,
  signIn,
  signOut,
  signUp,
  subscribeToAuth,
} from '../services/auth'

jest.mock('@/lib/firebase', () => ({ getFirebaseAuth: jest.fn() }))
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  deleteUser: jest.fn(),
  EmailAuthProvider: {
    credential: jest.fn((email, password) => ({ email, password })),
  },
  onAuthStateChanged: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
}))

const auth = { languageCode: null } as Auth
const user = { uid: 'u1', email: 'ana@example.com', displayName: 'Ana' } as User
const credential = { user } as UserCredential
const firebaseError = (code: string) => Object.assign(new Error(code), { code })

describe('auth service', () => {
  beforeEach(() => {
    jest.mocked(getFirebaseAuth).mockReturnValue(auth)
  })

  it('signs in with the trimmed email and returns the account', async () => {
    jest.mocked(signInWithEmailAndPassword).mockResolvedValue(credential)

    await expect(signIn(' ana@example.com ', 'secret')).resolves.toEqual({
      uid: 'u1',
      email: 'ana@example.com',
    })
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      'ana@example.com',
      'secret'
    )
  })

  it('creates an account', async () => {
    jest.mocked(createUserWithEmailAndPassword).mockResolvedValue(credential)

    await expect(signUp('ana@example.com', 'secret')).resolves.toEqual({
      uid: 'u1',
      email: 'ana@example.com',
    })
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      'ana@example.com',
      'secret'
    )
  })

  it('rejects with an AuthError the screen can explain', async () => {
    jest
      .mocked(signInWithEmailAndPassword)
      .mockRejectedValue(firebaseError('auth/invalid-credential'))

    await expect(signIn('ana@example.com', 'wrong!')).rejects.toMatchObject({
      name: 'AuthError',
      code: 'invalidCredentials',
    })
  })

  it('signs out', async () => {
    jest.mocked(firebaseSignOut).mockResolvedValue()

    await signOut()

    expect(firebaseSignOut).toHaveBeenCalledWith(auth)
  })

  it('sends the password reset email in the app language', async () => {
    jest.mocked(sendPasswordResetEmail).mockResolvedValue()

    await sendPasswordReset(' ana@example.com', 'pt-BR')

    expect(sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.objectContaining({ languageCode: 'pt-BR' }),
      'ana@example.com'
    )
  })

  describe('deleteAccount', () => {
    const signedIn = { ...auth, currentUser: user } as Auth

    it('checks the password again, then deletes the data and the account', async () => {
      jest.mocked(getFirebaseAuth).mockReturnValue(signedIn)
      jest.mocked(reauthenticateWithCredential).mockResolvedValue(credential)
      jest.mocked(deleteUser).mockResolvedValue()

      await deleteAccount('secret')

      expect(EmailAuthProvider.credential).toHaveBeenCalledWith(
        'ana@example.com',
        'secret'
      )
      expect(reauthenticateWithCredential).toHaveBeenCalledWith(user, {
        email: 'ana@example.com',
        password: 'secret',
      })
      expect(deleteUser).toHaveBeenCalledWith(user)
      const order = [reauthenticateWithCredential, apiRequest, deleteUser].map(
        call => jest.mocked(call as jest.Mock).mock.invocationCallOrder[0] ?? 0
      )
      expect(apiRequest).toHaveBeenCalledWith('DELETE', '/account')
      expect(order).toEqual([...order].sort((a, b) => a - b))
    })

    it('keeps the account when its data could not be deleted', async () => {
      jest.mocked(getFirebaseAuth).mockReturnValue(signedIn)
      jest.mocked(reauthenticateWithCredential).mockResolvedValue(credential)
      failNextRequest()

      await expect(deleteAccount('secret')).rejects.toMatchObject({
        code: 'network',
      })
      expect(deleteUser).not.toHaveBeenCalled()
    })

    it("doesn't delete anything when the password is wrong", async () => {
      jest.mocked(getFirebaseAuth).mockReturnValue(signedIn)
      jest
        .mocked(reauthenticateWithCredential)
        .mockRejectedValue(firebaseError('auth/invalid-credential'))

      await expect(deleteAccount('wrong!')).rejects.toMatchObject({
        code: 'invalidCredentials',
      })
      expect(apiRequest).not.toHaveBeenCalled()
      expect(deleteUser).not.toHaveBeenCalled()
    })

    it('rejects when nobody is signed in', async () => {
      await expect(deleteAccount('secret')).rejects.toMatchObject({
        code: 'unknown',
      })
      expect(reauthenticateWithCredential).not.toHaveBeenCalled()
      expect(deleteUser).not.toHaveBeenCalled()
    })
  })

  it('reports each session change as an account or null', () => {
    const unsubscribe = jest.fn()
    let emit: (value: User | null) => void = () => {}
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, listener) => {
      if (typeof listener === 'function') {
        emit = listener
      }
      return unsubscribe
    })
    const listener = jest.fn()

    const stop = subscribeToAuth(listener)
    emit(user)
    emit(null)
    stop()

    expect(listener.mock.calls).toEqual([
      [{ uid: 'u1', email: 'ana@example.com' }],
      [null],
    ])
    expect(unsubscribe).toHaveBeenCalled()
  })

  describe('without a Firebase config', () => {
    beforeEach(() => jest.mocked(getFirebaseAuth).mockReturnValue(null))

    it('is unavailable and rejects requests', async () => {
      expect(isAuthAvailable()).toBe(false)
      await expect(signIn('ana@example.com', 'secret')).rejects.toMatchObject({
        code: 'unavailable',
      })
      expect(signInWithEmailAndPassword).not.toHaveBeenCalled()
    })

    it('never reports a session', () => {
      const listener = jest.fn()
      subscribeToAuth(listener)()
      expect(onAuthStateChanged).not.toHaveBeenCalled()
      expect(listener).not.toHaveBeenCalled()
    })
  })
})
