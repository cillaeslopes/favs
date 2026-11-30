/** A row of the icon sheet's grid: a group's heading, or up to `columns` icons. */
export type IconGridRow<Icon extends string, GroupId extends string> =
  | { kind: 'heading'; key: string; groupId: GroupId }
  | { kind: 'icons'; key: string; icons: readonly Icon[] };

function chunk<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    rows.push(items.slice(start, start + size));
  }
  return rows;
}

/** Rows for browsing: each group's heading, then its icons, `columns` per row. */
export function groupedIconRows<Icon extends string, GroupId extends string>(
  groups: readonly { id: GroupId; icons: readonly Icon[] }[],
  columns: number,
): IconGridRow<Icon, GroupId>[] {
  return groups.flatMap((group) => [
    { kind: 'heading' as const, key: `heading-${group.id}`, groupId: group.id },
    ...chunk(group.icons, columns).map((icons, index) => ({
      kind: 'icons' as const,
      key: `${group.id}-${index}`,
      icons,
    })),
  ]);
}

/** Rows for search results: just the icons, in their ranked order, without headings. */
export function plainIconRows<Icon extends string, GroupId extends string>(
  icons: readonly Icon[],
  columns: number,
): IconGridRow<Icon, GroupId>[] {
  return chunk(icons, columns).map((row, index) => ({
    kind: 'icons' as const,
    key: `results-${index}`,
    icons: row,
  }));
}

/**
 * Position of every row, for FlatList's `getItemLayout`: headings and icon rows each have a fixed
 * height (spacing included), so rows can be placed without measuring them.
 */
export function iconGridLayout(
  rows: readonly IconGridRow<string, string>[],
  heights: { heading: number; icons: number },
): (index: number) => { length: number; offset: number; index: number } {
  const offsets: number[] = [];
  let offset = 0;
  for (const row of rows) {
    offsets.push(offset);
    offset += heights[row.kind === 'heading' ? 'heading' : 'icons'];
  }
  return (index) => {
    const row = rows[index];
    const length = row ? heights[row.kind === 'heading' ? 'heading' : 'icons'] : 0;
    return { length, offset: offsets[index] ?? offset, index };
  };
}
