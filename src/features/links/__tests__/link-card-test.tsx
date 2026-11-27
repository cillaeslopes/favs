import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { i18n } from '@/i18n';

import { LinkCard } from '../components/link-card';
import type { SavedLink } from '../types';

const link: SavedLink = {
  id: 'l1',
  title: 'Designing calm interfaces',
  url: 'https://www.smashingmagazine.com/category/design',
  tags: ['design', 'ux', 'reading', 'later'],
  createdAt: '2026-11-25T12:00:00Z',
};

describe('<LinkCard />', () => {
  beforeEach(() => i18n.changeLanguage('en'));
  afterEach(() => jest.restoreAllMocks());

  it('shows the title, the domain and at most three tags', async () => {
    await render(<LinkCard link={link} onPressMenu={jest.fn()} />);

    expect(screen.getByText('Designing calm interfaces')).toBeTruthy();
    expect(screen.getByText('smashingmagazine.com')).toBeTruthy();
    expect(screen.getByText('design')).toBeTruthy();
    expect(screen.getByText('ux')).toBeTruthy();
    expect(screen.getByText('reading')).toBeTruthy();
    expect(screen.queryByText('later')).toBeNull();
  });

  it('opens the URL when the card is pressed', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await render(<LinkCard link={link} onPressMenu={jest.fn()} />);

    await fireEvent.press(screen.getByRole('link', { name: /Designing calm interfaces/ }));

    expect(openURL).toHaveBeenCalledWith(link.url);
  });

  it('calls onPressMenu, not openURL, from the menu button', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    const onPressMenu = jest.fn();
    await render(<LinkCard link={link} onPressMenu={onPressMenu} />);

    await fireEvent.press(screen.getByRole('button', { name: `More actions for ${link.title}` }));

    expect(onPressMenu).toHaveBeenCalledWith(link);
    expect(openURL).not.toHaveBeenCalled();
  });
});
