import { fireEvent, render, screen } from '@testing-library/react-native';

import { i18n } from '@/i18n';

import { TagsOverview } from '../components/tags-overview';
import { LinksProvider } from '../hooks/use-links';
import type { SavedLink } from '../types';

const link = (id: string, tags: string[]): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags,
  createdAt: '2026-11-01T00:00:00Z',
});

const links = [
  link('a', ['Café', 'recipes']),
  link('b', ['recipes', 'travel']),
  link('c', ['recipes']),
];

async function renderOverview(initialLinks: SavedLink[] = links) {
  const onOpen = jest.fn();
  await render(
    <LinksProvider initialLinks={initialLinks}>
      <TagsOverview onOpen={onOpen} />
    </LinksProvider>,
  );
  return onOpen;
}

const rowLabels = () =>
  screen.getAllByRole('button').map((row) => row.props.accessibilityLabel as string);

describe('<TagsOverview />', () => {
  beforeEach(() => i18n.changeLanguage('en'));

  it('lists every tag, most used first, with how many links have it', async () => {
    await renderOverview();

    expect(rowLabels()).toEqual(['recipes, 3 links', 'Café, 1 link', 'travel, 1 link']);
  });

  it('narrows the list as you search, ignoring case and accents', async () => {
    await renderOverview();

    await fireEvent.changeText(screen.getByPlaceholderText('Search your tags'), 'CAFE');

    expect(rowLabels()).toEqual(['Café, 1 link']);
  });

  it('says so when nothing matches', async () => {
    await renderOverview();

    await fireEvent.changeText(screen.getByPlaceholderText('Search your tags'), ' #zzz ');

    expect(screen.getByText('No tags match “zzz”.')).toBeTruthy();
  });

  it('opens a tag', async () => {
    const onOpen = await renderOverview();

    await fireEvent.press(screen.getByRole('button', { name: 'travel, 1 link' }));

    expect(onOpen).toHaveBeenCalledWith('travel');
  });

  it('explains where tags come from when there are none', async () => {
    await renderOverview([link('a', [])]);

    expect(
      screen.getByText("No tags yet. Add tags to your links and they'll show up here."),
    ).toBeTruthy();
    expect(screen.queryByPlaceholderText('Search your tags')).toBeNull();
  });
});
