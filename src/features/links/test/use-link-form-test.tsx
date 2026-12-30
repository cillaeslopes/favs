import { act, renderHook, waitFor } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { useLinkForm } from '../hooks/use-link-form'
import { LinksProvider } from '../hooks/use-links'
import { savedLinks, seedApi } from '@/lib/test/fake-api'

function Wrapper({ children }: { children: ReactNode }) {
  return <LinksProvider initialLinks={[]}>{children}</LinksProvider>
}

describe('useLinkForm', () => {
  beforeEach(() => seedApi())
  afterEach(() => jest.restoreAllMocks())

  it('stores the link once when save is called twice in a row', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response('<title>Calm</title>', {
          headers: { 'content-type': 'text/html' },
        })
    )
    const onSaved = jest.fn()
    const { result } = await renderHook(() => useLinkForm({ onSaved }), {
      wrapper: Wrapper,
    })

    await act(async () => result.current.changeUrl('https://example.com/calm'))
    await waitFor(() => expect(result.current.status).toBe('loaded'))

    await act(async () => {
      await Promise.all([result.current.save(), result.current.save()])
    })

    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(savedLinks()).toHaveLength(1)
  })
})
