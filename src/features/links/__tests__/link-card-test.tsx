import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, Linking, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { i18n } from '@/i18n';

import { LinkCard } from '../components/link-card';
import { LinksProvider, useLinks } from '../hooks/use-links';
import { loadLinks } from '../services/links-storage';
import type { SavedLink } from '../types';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const link: SavedLink = {
  id: 'l1',
  title: 'Designing calm interfaces',
  url: 'https://www.smashingmagazine.com/category/design',
  tags: ['design', 'ux', 'reading', 'later'],
  createdAt: '2026-11-25T12:00:00Z',
};

/** Renders the card for every link in the store, like a list screen would. */
function Cards({ onEdit }: { onEdit: (link: SavedLink) => void }) {
  const { links } = useLinks();
  return links.map((item) => <LinkCard key={item.id} link={item} onEdit={onEdit} />);
}

async function renderCard(onEdit = jest.fn()) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <LinksProvider initialLinks={[link]}>
        <Cards onEdit={onEdit} />
      </LinksProvider>
    </SafeAreaProvider>,
  );
  return onEdit;
}

async function openMenu() {
  await fireEvent.press(screen.getByRole('button', { name: `More actions for ${link.title}` }), {
    nativeEvent: { pageX: 360, pageY: 200 },
  });
}

/** Presses a button of the last `Alert.alert` call. */
async function pressAlertButton(alert: jest.SpyInstance, text: string) {
  const buttons: AlertButton[] = alert.mock.calls.at(-1)[2];
  await buttons.find((button) => button.text === text)?.onPress?.();
}

describe('<LinkCard />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await i18n.changeLanguage('en');
  });
  afterEach(() => jest.restoreAllMocks());

  it('shows the title, the domain and at most three tags', async () => {
    await renderCard();

    expect(screen.getByText('Designing calm interfaces')).toBeTruthy();
    expect(screen.getByText('smashingmagazine.com')).toBeTruthy();
    expect(screen.getByText('design')).toBeTruthy();
    expect(screen.getByText('ux')).toBeTruthy();
    expect(screen.getByText('reading')).toBeTruthy();
    expect(screen.queryByText('later')).toBeNull();
  });

  it('opens the URL when the card is pressed', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await renderCard();

    await fireEvent.press(screen.getByRole('link', { name: /Designing calm interfaces/ }));

    expect(openURL).toHaveBeenCalledWith(link.url);
  });

  it('opens the actions menu, not the URL, from the menu button', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await renderCard();

    await openMenu();

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Add to collection' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeTruthy();
    expect(openURL).not.toHaveBeenCalled();
  });

  it('closes the menu from the backdrop', async () => {
    await renderCard();
    await openMenu();

    await fireEvent.press(screen.getByRole('button', { name: 'Close menu' }));

    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull();
  });

  it('hands the link to onEdit and closes the menu', async () => {
    const onEdit = await renderCard();
    await openMenu();

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Edit' }));

    expect(onEdit).toHaveBeenCalledWith(link);
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull();
  });

  it('shows "coming soon" for collections', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderCard();
    await openMenu();

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Add to collection' }));

    expect(alert).toHaveBeenCalledWith('Coming soon', 'Adding links to collections is on the way.');
  });

  it('deletes the link after confirmation', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderCard();
    await openMenu();

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(alert).toHaveBeenCalledWith(
      'Delete link?',
      'This link will be removed from Favs.',
      expect.any(Array),
    );

    await pressAlertButton(alert, 'Delete');

    await waitFor(() => expect(screen.queryByText('Designing calm interfaces')).toBeNull());
    expect(await loadLinks()).toEqual([]);
  });

  it('keeps the link when deletion is cancelled', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderCard();
    await openMenu();
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }));

    await pressAlertButton(alert, 'Cancel');

    expect(screen.getByText('Designing calm interfaces')).toBeTruthy();
  });

  it('explains when deleting fails, and keeps the link', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await renderCard();
    await openMenu();
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }));

    await pressAlertButton(alert, 'Delete');

    await waitFor(() =>
      expect(alert).toHaveBeenLastCalledWith("Couldn't delete the link. Try again."),
    );
    expect(screen.getByText('Designing calm interfaces')).toBeTruthy();
  });
});
