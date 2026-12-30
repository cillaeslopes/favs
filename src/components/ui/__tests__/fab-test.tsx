import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'

import { colors } from '@/theme'

import { Fab } from '../fab'

const backgroundOf = (label: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name: label }).props.style)
    .backgroundColor

describe('<Fab />', () => {
  it('is a labeled button', async () => {
    const onPress = jest.fn()
    await render(<Fab accessibilityLabel="Add a link" onPress={onPress} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Add a link' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('is yellow by default and purple as the primary variant', async () => {
    await render(
      <>
        <Fab accessibilityLabel="Add a link" onPress={jest.fn()} />
        <Fab
          accessibilityLabel="New collection"
          variant="primary"
          onPress={jest.fn()}
        />
      </>
    )

    expect(backgroundOf('Add a link')).toBe(colors.accent)
    expect(backgroundOf('New collection')).toBe(colors.primary)
  })
})
