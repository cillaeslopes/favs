import type { IconName } from '@/components/ui';

export type Collection = {
  id: string;
  name: string;
  /** Placeholder icon until the project provides its own collection icons. */
  icon: IconName;
  linkCount: number;
};
