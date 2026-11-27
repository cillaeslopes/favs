import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TagsScreen from '@/app/(tabs)/tags';
import { LinksProvider, type SavedLink } from '@/features/links';
import { i18n } from '@/i18n';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const links: SavedLink[] = [
  {
    id: 'l1',
    title: 'Sourdough',
    url: 'https://example.com/sourdough',
    tags: ['recipes', 'weekend plans'],
    createdAt: '2026-11-20T09:00:00Z',
  },
];

describe('<TagsScreen />', () => {
  beforeEach(() => i18n.changeLanguage('en'));
  afterEach(() => jest.restoreAllMocks());

  it('shows the title and opens a tag', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <LinksProvider initialLinks={links}>
          <TagsScreen />
        </LinksProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByRole('header', { name: 'Tags' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'weekend plans, 1 link' }));

    expect(push).toHaveBeenCalledWith({
      pathname: '/tag/[tag]',
      params: { tag: 'weekend plans' },
    });
  });
});
