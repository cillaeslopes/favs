import { act, renderHook } from '@testing-library/react-native'

import { useAccountForm } from '../hooks/use-account-form'
import { signIn } from '../services/auth'

jest.mock('../services/auth', () => ({
  sendPasswordReset: jest.fn(),
  signIn: jest.fn(),
  signUp: jest.fn(),
}))

describe('useAccountForm', () => {
  it('sends one request at a time', async () => {
    let finish: () => void = () => {}
    jest
      .mocked(signIn)
      .mockImplementation(
        () =>
          new Promise(
            resolve => (finish = () => resolve({ uid: 'u1', email: null }))
          )
      )
    const { result } = await renderHook(() =>
      useAccountForm({ language: 'en' })
    )
    await act(() => {
      result.current.setEmail('ana@example.com')
      result.current.setPassword('secret')
    })

    let first: Promise<boolean> = Promise.resolve(false)
    let second: Promise<boolean> = Promise.resolve(false)
    await act(() => {
      first = result.current.submit()
      second = result.current.submit()
    })
    expect(result.current.busy).toBe(true)
    await act(async () => finish())

    await expect(first).resolves.toBe(true)
    await expect(second).resolves.toBe(false)
    expect(signIn).toHaveBeenCalledTimes(1)
    expect(result.current.busy).toBe(false)
  })

  it('treats an unexpected failure as unknown', async () => {
    jest.mocked(signIn).mockRejectedValue(new Error('boom'))
    const { result } = await renderHook(() =>
      useAccountForm({ language: 'en' })
    )
    await act(() => {
      result.current.setEmail('ana@example.com')
      result.current.setPassword('secret')
    })

    await act(async () => {
      await expect(result.current.submit()).resolves.toBe(false)
    })

    expect(result.current.requestError).toBe('unknown')
  })
})
