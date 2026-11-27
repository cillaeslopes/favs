import type { SavedLink } from './types';

/**
 * Mock data until persistence exists. Intentionally unordered (sorting is tested) and includes
 * a broken image URL and a link without image, to exercise the image fallback.
 */
export const mockLinks: SavedLink[] = [
  {
    id: 'l1',
    title: 'The ultimate guide to sourdough bread at home',
    url: 'https://www.kingarthurbaking.com/recipes/sourdough',
    imageUrl: 'https://picsum.photos/seed/favs-bread/400',
    tags: ['recipes', 'baking', 'weekend'],
    createdAt: '2026-11-20T09:15:00Z',
  },
  {
    id: 'l2',
    title: 'Hidden beaches of the Portuguese coast you should visit before everyone else does',
    url: 'https://www.lonelyplanet.com/portugal',
    imageUrl: 'https://picsum.photos/seed/favs-beach/400',
    tags: ['travel', 'portugal'],
    createdAt: '2026-11-26T18:40:00Z',
  },
  {
    id: 'l3',
    title: 'Designing calm interfaces',
    url: 'https://www.smashingmagazine.com/category/design',
    imageUrl: 'https://images.invalid/favs/broken-preview.jpg',
    tags: ['design', 'ux', 'reading', 'later'],
    createdAt: '2026-11-25T12:00:00Z',
  },
  {
    id: 'l4',
    title: 'React Native performance checklist',
    url: 'https://reactnative.dev/docs/performance',
    tags: ['dev'],
    createdAt: '2026-11-24T08:30:00Z',
  },
  {
    id: 'l5',
    title: 'A slow morning playlist',
    url: 'https://open.spotify.com',
    imageUrl: 'https://picsum.photos/seed/favs-music/400',
    tags: [],
    createdAt: '2026-11-18T07:05:00Z',
  },
];
