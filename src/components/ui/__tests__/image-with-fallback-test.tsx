import { fireEvent, render, screen } from '@testing-library/react-native'

import { ImageWithFallback } from '@/components/ui'

const style = { width: 88, height: 88 }

describe('<ImageWithFallback />', () => {
  it('shows the image while it has not failed', async () => {
    await render(
      <ImageWithFallback
        source="https://example.com/a.jpg"
        style={style}
        testID="img"
      />
    )

    expect(screen.getByTestId('img')).toBeTruthy()
    expect(screen.queryByTestId('img-fallback')).toBeNull()
  })

  it('replaces a failed image with a placeholder of the same size', async () => {
    await render(
      <ImageWithFallback
        source="https://example.com/a.jpg"
        style={style}
        testID="img"
      />
    )

    await fireEvent(screen.getByTestId('img'), 'error', {
      nativeEvent: { error: 'not found' },
    })

    expect(screen.queryByTestId('img')).toBeNull()
    expect(screen.getByTestId('img-fallback')).toHaveStyle(style)
  })

  it('shows the placeholder when there is no source', async () => {
    await render(
      <ImageWithFallback source={undefined} style={style} testID="img" />
    )

    expect(screen.getByTestId('img-fallback')).toBeTruthy()
  })
})
