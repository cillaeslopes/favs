import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useAddLinkForm } from '../hooks/use-add-link-form';
import { LinksProvider } from '../hooks/use-links';
import { loadLinks } from '../services/links-storage';

function Wrapper({ children }: { children: ReactNode }) {
  return <LinksProvider initialLinks={[]}>{children}</LinksProvider>;
}

describe('useAddLinkForm', () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('stores the link once when save is called twice in a row', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(
        async () =>
          new Response('<title>Calm</title>', { headers: { 'content-type': 'text/html' } }),
      );
    const onSaved = jest.fn();
    const { result } = await renderHook(() => useAddLinkForm({ onSaved }), { wrapper: Wrapper });

    await act(async () => result.current.changeUrl('https://example.com/calm'));
    await waitFor(() => expect(result.current.status).toBe('loaded'));

    await act(async () => {
      await Promise.all([result.current.save(), result.current.save()]);
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(await loadLinks()).toHaveLength(1);
  });
});
