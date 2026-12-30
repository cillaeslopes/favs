import { fireEvent, render, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { i18n } from '@/i18n'

import { IconPicker } from '../components/icon-picker'
import type { CollectionIconName } from '../icons'

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

let chosen: CollectionIconName | undefined

function Picker({ initial }: { initial: CollectionIconName }) {
  const [icon, setIcon] = useState(initial)
  return (
    <IconPicker
      value={icon}
      onChange={next => {
        chosen = next
        setIcon(next)
      }}
    />
  )
}

async function renderPicker(initial: CollectionIconName = 'folder') {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Picker initial={initial} />
    </SafeAreaProvider>
  )
}

/** The icons in the form's row, by name (the sheet isn't open in these tests). */
const rowRadios = () =>
  screen
    .getAllByRole('radio')
    .map(radio => radio.props.accessibilityLabel as string)

describe('<IconPicker />', () => {
  beforeEach(async () => {
    chosen = undefined
    await i18n.changeLanguage('en')
  })

  it('shows the main icons in one row, then a "+" for all icons', async () => {
    await renderPicker()

    expect(rowRadios()).toEqual([
      'Folder',
      'Heart',
      'Star',
      'Sparkles',
      'Ideas',
    ])
    expect(screen.getByRole('radio', { name: 'Folder' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'All icons' })).toBeTruthy()
  })

  it('puts a chosen icon that is not a main one first', async () => {
    await renderPicker('paw-print')

    expect(rowRadios()[0]).toBe('Pets')
    expect(screen.getByRole('radio', { name: 'Pets' })).toBeChecked()
  })

  it('shows the best matches in the row while searching', async () => {
    await renderPicker()

    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'travel')
    expect(rowRadios()[0]).toBe('Travel')
    await fireEvent.press(screen.getByRole('radio', { name: 'Travel' }))

    expect(chosen).toBe('plane')
  })

  it('finds clay among the arts and crafts', async () => {
    await renderPicker()

    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'clay')

    expect(rowRadios()[0]).toBe('Clay')
  })

  it('only offers the icon choices', async () => {
    await renderPicker()

    // `castle` is a Lucide icon, but not one of the choices.
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'castle')

    expect(screen.getByText('No icons match.')).toBeTruthy()
  })

  it("finds icons by Lucide's keywords, after names", async () => {
    await renderPicker()

    // No icon is called "kitten": cat is tagged with it.
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'kitten')

    expect(rowRadios()[0]).toBe('Cat')
  })

  it('says so when nothing matches', async () => {
    await renderPicker()

    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'zzzz')

    expect(screen.getByText('No icons match.')).toBeTruthy()
  })

  it('shows each group under its title in the sheet, and no titles while searching', async () => {
    await renderPicker()

    await fireEvent.press(screen.getByRole('button', { name: 'All icons' }))
    expect(screen.getByRole('header', { name: 'Main' })).toBeTruthy()
    expect(
      screen.getByRole('header', { name: 'Favorites and ideas' })
    ).toBeTruthy()

    const sheetSearch = screen.getAllByLabelText('Search icons').at(-1)
    if (!sheetSearch) {
      throw new Error('No search field in the sheet')
    }
    await fireEvent.changeText(sheetSearch, 'heart')
    expect(screen.queryByRole('header', { name: 'Main' })).toBeNull()
    expect(
      screen.getAllByRole('radio', { name: 'Heart' }).length
    ).toBeGreaterThan(0)
  })

  it('opens all the choices in a sheet, searchable, and picks one', async () => {
    await renderPicker()
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'food')

    await fireEvent.press(screen.getByRole('button', { name: 'All icons' }))
    expect(screen.getByText('Choose an icon')).toBeTruthy()
    // The sheet starts from what was typed in the form.
    const sheetSearch = screen.getAllByLabelText('Search icons').at(-1)
    expect(sheetSearch?.props.value).toBe('food')

    if (!sheetSearch) {
      throw new Error('No search field in the sheet')
    }
    await fireEvent.changeText(sheetSearch, 'cat')
    await fireEvent.press(
      screen.getAllByRole('radio', { name: 'Cat' }).at(-1) ?? sheetSearch
    )

    expect(chosen).toBe('cat')
    expect(screen.queryByText('Choose an icon')).toBeNull()
  })
})
