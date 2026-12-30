import { isPlaceholderColor, palette } from '@/theme'

import {
  pickPlaceholderColor,
  placeholderColorOf,
} from '../services/placeholder-color'

describe('pickPlaceholderColor', () => {
  it('can be any color: the random range covers all of them', () => {
    expect(pickPlaceholderColor(() => 0)).toBe('#'.padEnd(7, '0'))
    expect(pickPlaceholderColor(() => 0.5)).toBe('#80'.padEnd(7, '0'))
    expect(pickPlaceholderColor(() => 0.9999999999)).toBe('#'.padEnd(7, 'F'))
    expect(pickPlaceholderColor(() => 1)).toBe('#'.padEnd(7, 'F'))
  })

  it('gives a #RRGGBB color', () => {
    for (let i = 0; i < 50; i++) {
      expect(isPlaceholderColor(pickPlaceholderColor())).toBe(true)
    }
  })
})

describe('placeholderColorOf', () => {
  it('uses the saved color', () => {
    expect(
      placeholderColorOf({ id: 'a', placeholderColor: palette.teal })
    ).toBe(palette.teal)
  })

  it('reads a named color from before as its exact color', () => {
    // As links saved before any color could be used have it: not a `#RRGGBB` string.
    const older = JSON.parse('{"id":"a","placeholderColor":"teal"}') as {
      id: string
    }
    expect(placeholderColorOf(older)).toBe(palette.teal)
  })

  it('derives a stable color from the id for older links', () => {
    const color = placeholderColorOf({ id: 'l1' })

    expect(isPlaceholderColor(color)).toBe(true)
    expect(placeholderColorOf({ id: 'l1' })).toBe(color)
    expect(placeholderColorOf({ id: 'l2' })).not.toBe(color)
  })
})
