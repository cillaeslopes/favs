import type { PlaceholderColor } from '@/theme';

export type SavedLink = {
  id: string;
  title: string;
  url: string;
  /** Preview image: a web URL or a file stored on the device. Missing or broken shows a star. */
  imageUrl?: string;
  /** Color of the star shown instead of a missing image. Older links derive one from the id. */
  placeholderColor?: PlaceholderColor;
  /** Ids of the collections the link belongs to. Missing = none (older links). */
  collectionIds?: string[];
  tags: string[];
  /** ISO 8601 date. */
  createdAt: string;
};

/** Title and preview image read from a link's page. Missing values are omitted. */
export type LinkMetadata = {
  title?: string;
  imageUrl?: string;
};

/** What the link form saves. Id and creation date are filled in by `createLink`. */
export type NewLink = {
  url: string;
  title: string;
  imageUrl?: string;
  placeholderColor: PlaceholderColor;
  /** Omit to keep the link's current collections when updating (none for a new link). */
  collectionIds?: string[];
  /** Omit to keep the link's current tags when updating (none for a new link). */
  tags?: string[];
};
