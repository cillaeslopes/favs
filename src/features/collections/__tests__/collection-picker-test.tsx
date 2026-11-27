import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { i18n } from '@/i18n';

import { CollectionForm } from '../components/collection-form';
import { CollectionPicker } from '../components/collection-picker';
import { CollectionsProvider } from '../hooks/use-collections';
import { mockCollections, mockGroups } from '../mock-data';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

async function renderPicker(initialSelected: string[] = []) {
  const onDone = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={{ collections: mockCollections, groups: mockGroups }}>
        <CollectionPicker
          visible
          initialSelected={initialSelected}
          onClose={onClose}
          onDone={onDone}
        />
      </CollectionsProvider>
    </SafeAreaProvider>,
  );
  return { onDone, onClose };
}

describe('<CollectionPicker />', () => {
  beforeEach(() => i18n.changeLanguage('en'));
  afterEach(() => jest.restoreAllMocks());

  it('lists the existing collections, with the initial ones checked', async () => {
    await renderPicker(['c2']);

    expect(screen.getByText('Add to collection')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    expect(screen.getByRole('checkbox', { name: 'Travel ideas' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Reading list' })).not.toBeChecked();
  });

  it('returns the checked collections in list order on Done, and closes', async () => {
    const { onDone, onClose } = await renderPicker(['c2']);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Dev resources' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Recipes to try' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Travel ideas' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));

    expect(onClose).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledWith(['c1', 'c5']);
  });

  it('closes from the backdrop without returning a choice', async () => {
    const { onDone, onClose } = await renderPicker();

    // The backdrop is hidden from screen readers (the panel is modal); a tap still closes it.
    await fireEvent.press(
      screen.getByRole('button', { name: 'Close', includeHiddenElements: true }),
    );

    expect(onClose).toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('closes and opens the new-collection screen from "New collection"', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    const { onDone, onClose } = await renderPicker();

    await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));

    expect(onClose).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/new-collection');
    expect(onDone).not.toHaveBeenCalled();
  });

  it('says so when there are no collections yet', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <CollectionsProvider initialData={{ collections: [], groups: [] }}>
          <CollectionPicker visible initialSelected={[]} onClose={jest.fn()} onDone={jest.fn()} />
        </CollectionsProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByText('No collections yet.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New collection' })).toBeTruthy();
  });

  describe('creating a collection from the picker', () => {
    /** The picker and, as if navigated to, the new-collection form (the push is mocked). */
    async function renderPickerThenForm(showForm = true) {
      jest.spyOn(router, 'push').mockImplementation(() => {});
      const onDone = jest.fn();
      const view = await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <CollectionsProvider initialData={{ collections: mockCollections, groups: mockGroups }}>
            <CollectionPicker visible initialSelected={[]} onClose={jest.fn()} onDone={onDone} />
            {showForm ? <CollectionForm onSaved={jest.fn()} /> : null}
          </CollectionsProvider>
        </SafeAreaProvider>,
      );
      return { onDone, view };
    }

    it('applies the checked collections plus the new one once it is created', async () => {
      const { onDone } = await renderPickerThenForm();

      await fireEvent.press(screen.getByRole('checkbox', { name: 'Reading list' }));
      await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));
      expect(onDone).not.toHaveBeenCalled();

      await fireEvent.changeText(screen.getByLabelText('Name'), 'Podcasts');
      await fireEvent.press(screen.getByRole('button', { name: 'Create collection' }));

      await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
      const [ids] = onDone.mock.calls[0];
      expect(ids).toHaveLength(2);
      expect(ids[0]).toBe('c3');
      expect(ids[1]).toMatch(/.+/);
      expect(ids[1]).not.toMatch(/^c\d$/);
    });

    it('still applies it when a group is created on the way', async () => {
      const { onDone } = await renderPickerThenForm();
      await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));

      await fireEvent.changeText(screen.getByLabelText('Name'), 'Podcasts');
      await fireEvent.press(screen.getByRole('button', { name: 'Add to a group' }));
      await fireEvent.press(screen.getByRole('button', { name: 'New group' }));
      await fireEvent.changeText(screen.getByLabelText('Group name'), 'Audio');
      await fireEvent.press(screen.getByRole('button', { name: 'Create group' }));
      await screen.findByText('In Audio');
      await fireEvent.press(screen.getByRole('button', { name: 'Create collection' }));

      await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    });

    it('applies nothing when the form is left without creating', async () => {
      const { onDone, view } = await renderPickerThenForm();
      await fireEvent.press(screen.getByRole('checkbox', { name: 'Reading list' }));
      await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));

      // Going back unmounts the form.
      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <CollectionsProvider initialData={{ collections: mockCollections, groups: mockGroups }}>
            <CollectionPicker visible initialSelected={[]} onClose={jest.fn()} onDone={onDone} />
          </CollectionsProvider>
        </SafeAreaProvider>,
      );

      // A collection created later, on another visit, isn't handed to this picker.
      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <CollectionsProvider initialData={{ collections: mockCollections, groups: mockGroups }}>
            <CollectionPicker visible initialSelected={[]} onClose={jest.fn()} onDone={onDone} />
            <CollectionForm onSaved={jest.fn()} />
          </CollectionsProvider>
        </SafeAreaProvider>,
      );
      await fireEvent.changeText(screen.getByLabelText('Name'), 'Later');
      await fireEvent.press(screen.getByRole('button', { name: 'Create collection' }));
      await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalled());

      expect(onDone).not.toHaveBeenCalled();
    });
  });
});
