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
