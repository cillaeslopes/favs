import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '@/app/(tabs)/index';
import { LinksProvider, type SavedLink } from '@/features/links';
import { CollectionsProvider, mockCollections, mockGroups } from '@/features/collections';
import { clearLanguagePreference, i18n, setLanguage } from '@/i18n';

const sampleCollections = { collections: mockCollections, groups: mockGroups };

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const savedLink: SavedLink = {
  id: 'l1',
  title: 'A slow morning playlist',
  collectionIds: ['c1'],
  url: 'https://open.spotify.com',
  tags: [],
  createdAt: '2026-11-18T07:05:00Z',
};

async function renderHome(links: SavedLink[] = [savedLink]) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={sampleCollections}>
        <LinksProvider initialLinks={links}>
          <HomeScreen />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>,
  );
}

describe('<HomeScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'));
  afterEach(async () => {
    jest.restoreAllMocks();
    await clearLanguagePreference();
  });

  it('renders the header, search and both sections', async () => {
    await renderHome();

    expect(screen.getByText('Your personal corner')).toBeTruthy();
    expect(screen.getByText('Keep the good stuff.')).toBeTruthy();
    expect(screen.getByPlaceholderText('Search your saved links')).toBeTruthy();
    expect(screen.getByText('Collections')).toBeTruthy();
    expect(screen.getByText('Recently saved')).toBeTruthy();
  });

  it('shows the saved links under Recently saved', async () => {
    await renderHome();

    expect(screen.getByText('A slow morning playlist')).toBeTruthy();
  });

  it('shows an empty state before any link is saved', async () => {
    await renderHome([]);

    expect(screen.getByText('Links you save will show up here.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'See all saved links' })).toBeNull();
  });

  it('opens the edit route from a link card menu', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await renderHome();

    await fireEvent.press(
      screen.getByRole('button', { name: 'More actions for A slow morning playlist' }),
      { nativeEvent: { pageX: 360, pageY: 400 } },
    );
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Edit' }));

    expect(push).toHaveBeenCalledWith({ pathname: '/edit-link/[id]', params: { id: 'l1' } });
  });

  it('counts the links in each collection', async () => {
    await renderHome();

    expect(screen.getByLabelText('Recipes to try, 1 link')).toBeTruthy();
    expect(screen.getByLabelText('Travel ideas, No links')).toBeTruthy();
  });

  it('shows an empty state before any collection is created', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <CollectionsProvider initialData={{ collections: [], groups: [] }}>
          <LinksProvider initialLinks={[]}>
            <HomeScreen />
          </LinksProvider>
        </CollectionsProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByText('Collections you create will show up here.')).toBeTruthy();
  });

  it('opens a collection from its row', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await renderHome();

    await fireEvent.press(screen.getByLabelText('Recipes to try, 1 link'));

    expect(push).toHaveBeenCalledWith({ pathname: '/collection/[id]', params: { id: 'c1' } });
  });

  it('navigates to the add-link route from the FAB', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await renderHome();

    await fireEvent.press(screen.getByRole('button', { name: 'Add link' }));

    expect(push).toHaveBeenCalledWith('/add-link');
  });

  it('opens all links from "See all" in Recently saved', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await renderHome();

    await fireEvent.press(screen.getByRole('button', { name: 'See all saved links' }));

    expect(push).toHaveBeenCalledWith('/all-links');
  });

  it('updates the UI when the language changes, without remounting', async () => {
    await renderHome();
    expect(screen.getByText('Keep the good stuff.')).toBeTruthy();

    await act(() => setLanguage('pt-BR'));

    expect(screen.getByText('Guarde o que vale a pena.')).toBeTruthy();
    expect(screen.getByText('Salvos recentemente')).toBeTruthy();
    expect(screen.getByPlaceholderText('Pesquise seus links salvos')).toBeTruthy();
    expect(screen.getAllByText('Ver tudo')).toHaveLength(2);
    expect(screen.getByText('A slow morning playlist')).toBeTruthy();
    // User content stays untouched.
    expect(screen.getByText('Recipes to try')).toBeTruthy();
    expect(screen.getByText('1 link')).toBeTruthy();
    expect(screen.getAllByText('Nenhum link')).toHaveLength(4);
  });
});
