import type { SavedLink } from '../types';
import { getDomain } from './get-domain';
import { getRecentLinks } from './get-recent-links';
import { searchKey } from './search-key';

/** The words of a search, as search keys (case and accents ignored). Empty for a blank search. */
export function searchWords(query: string): string[] {
  return searchKey(query).split(/\s+/).filter(Boolean);
}

/**
 * Links matching a search, newest first. A link matches when every word of the search appears
 * in its title, domain, tags or the names of its collections (case and accents ignored, anywhere
 * in the text: "pla" finds "playlist"). A blank search matches nothing.
 *
 * @param collectionNames Name per collection id (links only know the ids).
 */
export function searchLinks(
  links: readonly SavedLink[],
  query: string,
  collectionNames: ReadonlyMap<string, string> = new Map(),
): SavedLink[] {
  const words = searchWords(query);
  if (words.length === 0) return [];

  const matches = links.filter((link) => {
    const haystack = searchKey(
      [
        link.title,
        getDomain(link.url),
        ...link.tags,
        ...(link.collectionIds ?? []).map((id) => collectionNames.get(id) ?? ''),
      ].join('\n'),
    );
    return words.every((word) => haystack.includes(word));
  });
  return getRecentLinks(matches);
}
