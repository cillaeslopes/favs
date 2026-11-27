import { countLinksByCollection } from '../services/count-links-by-collection';
import type { SavedLink } from '../types';

const link = (id: string, collectionIds?: string[]): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags: [],
  createdAt: '2026-11-01T00:00:00Z',
  ...(collectionIds ? { collectionIds } : {}),
});

describe('countLinksByCollection', () => {
  it('counts each link once per collection', () => {
    const counts = countLinksByCollection([
      link('a', ['c1', 'c2']),
      link('b', ['c1', 'c1']),
      link('c'),
    ]);

    expect(Object.fromEntries(counts)).toEqual({ c1: 2, c2: 1 });
  });
});
