import {
  groupedIconRows,
  iconGridLayout,
  plainIconRows,
} from '../services/icon-grid'

const groups = [
  { id: 'main', icons: ['a', 'b', 'c'] },
  { id: 'more', icons: ['d', 'e', 'f', 'g', 'h'] },
]

describe('groupedIconRows', () => {
  it("puts each group's title before its icons, a few per row", () => {
    expect(groupedIconRows(groups, 2)).toEqual([
      { kind: 'heading', key: 'heading-main', groupId: 'main' },
      { kind: 'icons', key: 'main-0', icons: ['a', 'b'] },
      { kind: 'icons', key: 'main-1', icons: ['c'] },
      { kind: 'heading', key: 'heading-more', groupId: 'more' },
      { kind: 'icons', key: 'more-0', icons: ['d', 'e'] },
      { kind: 'icons', key: 'more-1', icons: ['f', 'g'] },
      { kind: 'icons', key: 'more-2', icons: ['h'] },
    ])
  })
})

describe('plainIconRows', () => {
  it('lists the icons in rows, without titles', () => {
    expect(plainIconRows(['a', 'b', 'c'], 2)).toEqual([
      { kind: 'icons', key: 'results-0', icons: ['a', 'b'] },
      { kind: 'icons', key: 'results-1', icons: ['c'] },
    ])
  })
})

describe('iconGridLayout', () => {
  it('places each row after the ones above it, titles and icon rows at their own heights', () => {
    const layout = iconGridLayout(groupedIconRows(groups, 2), {
      heading: 40,
      icons: 60,
    })

    expect(layout(0)).toEqual({ length: 40, offset: 0, index: 0 })
    expect(layout(1)).toEqual({ length: 60, offset: 40, index: 1 })
    expect(layout(3)).toEqual({ length: 40, offset: 160, index: 3 })
    expect(layout(6)).toEqual({ length: 60, offset: 320, index: 6 })
  })
})
