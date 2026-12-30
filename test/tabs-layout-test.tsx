import { fireEvent, screen } from '@testing-library/react-native'
import { Slot } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import TabsLayout from '@/app/(tabs)/_layout'
import { i18n } from '@/i18n'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <Slot />
    </SafeAreaProvider>
  )
}

/** A tab's screen, reduced to something the test can find. */
const stub = (testID: string) =>
  function Stub() {
    return <View testID={testID} />
  }

async function renderTabs() {
  await renderRouter(
    {
      '_layout': RootLayout,
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': stub('home-screen'),
      '(tabs)/collections': stub('collections-screen'),
      '(tabs)/tags': stub('tags-screen'),
      '(tabs)/account': stub('account-screen'),
    },
    { initialUrl: '/' }
  )
}

describe('tabs', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('has an Account tab that opens the account screen', async () => {
    await renderTabs()

    expect(
      screen.getAllByRole('tab').map(tab => tab.props.accessibilityLabel)
    ).toEqual(['Home', 'Collections', 'Tags', 'Account'])
    await fireEvent.press(screen.getByRole('tab', { name: 'Account' }))

    expect(screen.getByTestId('account-screen')).toBeTruthy()
    expect(
      screen.getByRole('tab', { name: 'Account' }).props.accessibilityState
    ).toEqual({
      selected: true,
    })
  })

  it('speaks Portuguese', async () => {
    await i18n.changeLanguage('pt-BR')
    await renderTabs()

    expect(screen.getByRole('tab', { name: 'Conta' })).toBeTruthy()
  })
})
