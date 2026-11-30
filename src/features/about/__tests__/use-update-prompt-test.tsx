import { renderHook, waitFor } from '@testing-library/react-native';
import { Alert, Linking, type AlertButton } from 'react-native';

import { i18n } from '@/i18n';

import { useUpdatePrompt } from '../hooks/use-update-prompt';
import { getInstalledVersion } from '../services/installed-version';

jest.mock('../services/installed-version', () => ({ getInstalledVersion: jest.fn() }));
const installedVersion = jest.mocked(getInstalledVersion);

const APK = 'https://expo.dev/artifacts/eas/app.apk';

function mockLatest(body: unknown, status = 200) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(body), { status }));
}

/** Lets the check's fetch and parsing finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('useUpdatePrompt', () => {
  let alert: jest.SpyInstance;
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    installedVersion.mockReturnValue({ name: '2.0.0', build: 2 });
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('says a newer version is available, with a link to download it', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    mockLatest({ version: '2.1.0', build: 3, url: APK });

    await renderHook(() => useUpdatePrompt(true));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'New version available',
        'Version 2.1.0 (3) of Favs is ready to download.',
        expect.any(Array),
      ),
    );
    const buttons: AlertButton[] = alert.mock.calls[0]?.[2] ?? [];
    expect(buttons.map(({ text }) => text)).toEqual(['Later', 'Download']);
    buttons.find(({ text }) => text === 'Download')?.onPress?.();
    expect(openURL).toHaveBeenCalledWith(APK);
  });

  it('says nothing when the app is up to date', async () => {
    const fetch = mockLatest({ version: '2.0.0', build: 2, url: APK });

    await renderHook(() => useUpdatePrompt(true));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await settle();

    expect(alert).not.toHaveBeenCalled();
  });

  it('says nothing when the check fails', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));

    await renderHook(() => useUpdatePrompt(true));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await settle();

    expect(alert).not.toHaveBeenCalled();
  });

  it("doesn't check in Expo Go, where the installed build is unknown", async () => {
    installedVersion.mockReturnValue({ name: '2.0.0', build: null });
    const fetch = mockLatest({ version: '2.1.0', build: 3, url: APK });

    await renderHook(() => useUpdatePrompt(true));
    await settle();

    expect(fetch).not.toHaveBeenCalled();
  });

  it('waits until the app is ready, then checks once', async () => {
    const fetch = mockLatest({ version: '2.1.0', build: 3, url: APK });

    const { rerender } = await renderHook(
      ({ ready }: { ready: boolean }) => useUpdatePrompt(ready),
      {
        initialProps: { ready: false },
      },
    );
    await settle();
    expect(fetch).not.toHaveBeenCalled();

    await rerender({ ready: true });
    await rerender({ ready: true });
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
