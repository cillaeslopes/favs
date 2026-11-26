import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Text } from '@/components/ui';
import { FontFamily } from '@/theme';

describe('<Text />', () => {
  it('applies the app font family by default', async () => {
    await render(<Text>Hello</Text>);

    expect(StyleSheet.flatten(screen.getByText('Hello').props.style)).toMatchObject({
      fontFamily: FontFamily.regular,
    });
  });

  it('lets callers extend the style', async () => {
    await render(<Text style={{ fontSize: 24 }}>Big</Text>);

    expect(StyleSheet.flatten(screen.getByText('Big').props.style)).toMatchObject({
      fontFamily: FontFamily.regular,
      fontSize: 24,
    });
  });
});
