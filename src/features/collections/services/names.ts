/**
 * Key for comparing collection and group names: case, surrounding spaces and repeated inner
 * spaces don't count ("  Reading   List" = "reading list"). Accents do ("Música" ≠ "Musica").
 */
export function nameKey(name: string): string {
  // Composed and decomposed accents ("é" as one or two code points) compare equal. Guarded in
  // case the JS engine lacks `normalize`; names typed on one keyboard are consistent anyway.
  const composed = typeof name.normalize === 'function' ? name.normalize('NFC') : name;
  return composed.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** The first item whose name matches `name` (see `nameKey`), if any. */
export function findByName<T extends { name: string }>(
  items: readonly T[],
  name: string,
): T | undefined {
  const key = nameKey(name);
  return items.find((item) => nameKey(item.name) === key);
}
