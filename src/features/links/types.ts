export type SavedLink = {
  id: string;
  title: string;
  url: string;
  /** Square preview image. Missing or broken images show a placeholder. */
  imageUrl?: string;
  tags: string[];
  /** ISO 8601 date. */
  createdAt: string;
};

/** Title and preview image read from a link's page. Missing values are omitted. */
export type LinkMetadata = {
  title?: string;
  imageUrl?: string;
};

/** What the add-link form saves. Id, tags and creation date are filled in by `createLink`. */
export type NewLink = {
  url: string;
  title: string;
  imageUrl?: string;
};
