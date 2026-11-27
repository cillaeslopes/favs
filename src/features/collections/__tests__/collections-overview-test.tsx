import { fireEvent, render, screen } from '@testing-library/react-native';

import { i18n } from '@/i18n';

import { CollectionsOverview } from '../components/collections-overview';
import { CollectionsProvider } from '../hooks/use-collections';
import { mockCollections, mockGroups } from '../mock-data';
import type { Collection, CollectionGroup } from '../types';

async function renderOverview(
  collections: Collection[] = mockCollections,
  groups: CollectionGroup[] = mockGroups,
) {
  const onOpen = jest.fn();
  const onCreate = jest.fn();
  await render(
    <CollectionsProvider initialData={{ collections, groups }}>
      <CollectionsOverview linkCounts={new Map([['c1', 3]])} onOpen={onOpen} onCreate={onCreate} />
    </CollectionsProvider>,
  );
  return { onOpen, onCreate };
}

describe('<CollectionsOverview />', () => {
  beforeEach(() => i18n.changeLanguage('en'));

  it('shows a section per group, then the other collections, with link counts', async () => {
    await renderOverview();

    expect(screen.getAllByRole('header').map((header) => header.props.children)).toEqual([
      'Weekend',
      'Other collections',
    ]);
    expect(screen.getAllByRole('button').map((row) => row.props.accessibilityLabel)).toEqual([
      'Recipes to try, 3 links',
      'Travel ideas, No links',
      'Design inspiration, No links',
      'Dev resources, No links',
      'Reading list, No links',
    ]);
  });

  it('shows no headers when no collection is in a group', async () => {
    await renderOverview(
      mockCollections.map(({ groupId: _group, ...collection }) => collection),
      [],
    );

    expect(screen.queryAllByRole('header')).toHaveLength(0);
    expect(screen.getAllByRole('button')).toHaveLength(5);
  });

  it('opens a collection', async () => {
    const { onOpen } = await renderOverview();

    await fireEvent.press(screen.getByRole('button', { name: /^Reading list/ }));

    expect(onOpen).toHaveBeenCalledWith(mockCollections[2]);
  });

  it('offers to create the first collection', async () => {
    const { onCreate } = await renderOverview([], []);

    expect(screen.getByText('No collections yet. Create one to organize your links.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));

    expect(onCreate).toHaveBeenCalled();
  });
});
