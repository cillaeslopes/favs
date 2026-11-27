import type { IconName } from '@/components/ui';
import type { CollectionColor } from '@/theme';

export type Collection = {
  id: string;
  name: string;
  /** One of `COLLECTION_ICONS`. */
  icon: IconName;
  color: CollectionColor;
  /** The group it belongs to, if any. */
  groupId?: string;
  /** ISO 8601 date. */
  createdAt: string;
};

/** A named set of collections. Just a name for now. */
export type CollectionGroup = {
  id: string;
  name: string;
};

/** What the new-collection form saves. Id and date are filled in by `createCollection`. */
export type NewCollection = {
  name: string;
  icon: IconName;
  color: CollectionColor;
  groupId?: string;
};
