import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '@/app/(tabs)/index';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

async function renderHome() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <HomeScreen />
    </SafeAreaProvider>,
  );
}

describe('<HomeScreen />', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders the header, search and both sections', async () => {
    await renderHome();

    expect(screen.getByText('YOUR PERSONAL CORNER')).toBeTruthy();
    expect(screen.getByText('Keep the good stuff.')).toBeTruthy();
    expect(screen.getByPlaceholderText('Search your saved links')).toBeTruthy();
    expect(screen.getByText('Collections')).toBeTruthy();
    expect(screen.getByText('Recently saved')).toBeTruthy();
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
});
