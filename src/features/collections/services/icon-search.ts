/** Words of an icon's name, for display and search: `paw-print` → `Paw print`. */
export function humanizeIconName(name: string): string {
  const words = name.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Lowercase, without accents or extra spaces, so `Coração ` matches `coracao`. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export type IconSearchTerms = {
  /** The icon's names (e.g. translated label and English name): matched first. */
  names: readonly string[]
  /** Keywords (Lucide's tags, e.g. `love` for heart): matched after names. */
  tags: readonly string[]
}

const startsAWord = (term: string, q: string) =>
  term.startsWith(q) || term.split(' ').some(word => word.startsWith(q))

/**
 * Icons matching `query`, best first:
 * 1. a name equal to the query, 2. a name word starting with it, 3. a tag equal to it,
 * 4. a name containing it, 5. a tag word starting with it.
 * Tags aren't matched inside words, which would be noisy ("art" in "heart"). Ties go to the
 * shorter icon name (simpler icons: `heart` before `heart-plus`), then to the order of `icons`.
 */
export function searchIcons<Name extends string>(
  query: string,
  icons: readonly Name[],
  termsOf: (icon: Name) => IconSearchTerms
): Name[] {
  const q = normalizeSearchText(query)
  if (!q) {
    return [...icons]
  }

  const ranked: { icon: Name; rank: number; index: number }[] = []
  icons.forEach((icon, index) => {
    const { names, tags } = termsOf(icon)
    let rank = Infinity
    for (const name of names.map(normalizeSearchText)) {
      if (name === q) {
        rank = Math.min(rank, 0)
      } else if (startsAWord(name, q)) {
        rank = Math.min(rank, 1)
      } else if (name.includes(q)) {
        rank = Math.min(rank, 3)
      }
    }
    for (const tag of tags.map(normalizeSearchText)) {
      if (tag === q) {
        rank = Math.min(rank, 2)
      } else if (startsAWord(tag, q)) {
        rank = Math.min(rank, 4)
      }
    }
    if (rank !== Infinity) {
      ranked.push({ icon, rank, index })
    }
  })
  return ranked
    .sort(
      (a, b) =>
        a.rank - b.rank || a.icon.length - b.icon.length || a.index - b.index
    )
    .map(({ icon }) => icon)
}
