import { fireEvent, render, screen } from '@testing-library/react-native'
import { Keyboard } from 'react-native'

import { Button } from '../button'

describe('<Button />', () => {
  afterEach(() => jest.restoreAllMocks())

  it('calls onPress', async () => {
    const onPress = jest.fn()
    await render(<Button label="Save" onPress={onPress} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('hides the keyboard first when it submits a form', async () => {
    const calls: string[] = []
    jest
      .spyOn(Keyboard, 'dismiss')
      .mockImplementation(() => calls.push('dismiss'))
    await render(
      <Button
        label="Save"
        onPress={() => calls.push('press')}
        dismissesKeyboard
      />
    )

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(calls).toEqual(['dismiss', 'press'])
  })

  it('leaves the keyboard alone otherwise', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})
    await render(<Button label="Add tags" onPress={jest.fn()} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Add tags' }))

    expect(dismiss).not.toHaveBeenCalled()
  })

  it('does nothing while disabled', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})
    const onPress = jest.fn()
    await render(
      <Button label="Save" onPress={onPress} disabled dismissesKeyboard />
    )

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(onPress).not.toHaveBeenCalled()
    expect(dismiss).not.toHaveBeenCalled()
  })
})
