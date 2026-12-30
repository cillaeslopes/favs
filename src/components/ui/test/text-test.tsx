import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'

import { Text } from '@/components/ui'
import { colors, typography } from '@/theme'

const styleOf = (text: string) =>
  StyleSheet.flatten(screen.getByText(text).props.style)

describe('<Text />', () => {
  it('uses the body variant and text color by default', async () => {
    await render(<Text>Hello</Text>)

    expect(styleOf('Hello')).toMatchObject({
      ...typography.body,
      color: colors.text,
    })
  })

  it('applies the given variant and color token', async () => {
    await render(
      <Text variant="title" color="primary">
        Title
      </Text>
    )

    expect(styleOf('Title')).toMatchObject({
      ...typography.title,
      color: colors.primary,
    })
  })

  it('lets callers extend the style', async () => {
    await render(<Text style={{ textAlign: 'center' }}>Centered</Text>)

    expect(styleOf('Centered')).toMatchObject({
      ...typography.body,
      textAlign: 'center',
    })
  })
})

describe('<Text /> fonts', () => {
  it('uses Kedebideri for metadata variants and Chilanka for titles', async () => {
    await render(
      <>
        <Text variant="meta">example.com</Text>
        <Text variant="title">Title</Text>
      </>
    )

    expect(styleOf('example.com').fontFamily).toBe('Kedebideri-Regular')
    expect(styleOf('Title').fontFamily).toBe('Chilanka-Regular')
  })
})
