import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { i18n } from '@/i18n';

import { CollectionPicker } from '../components/collection-picker';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

async function renderPicker(initialSelected: string[] = []) {
  const onDone = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionPicker
        visible
        initialSelected={initialSelected}
        onClose={onClose}
        onDone={onDone}
      />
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

  it('shows "coming soon" for creating a collection', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { onDone } = await renderPicker();

    await fireEvent.press(screen.getByRole('button', { name: 'New collection' }));

    expect(alert).toHaveBeenCalledWith('Coming soon', 'Creating collections is on the way.');
    expect(onDone).not.toHaveBeenCalled();
  });
});
