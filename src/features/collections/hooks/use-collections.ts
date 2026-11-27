import { mockCollections } from '../mock-data';
import type { Collection } from '../types';

/** The user's collections. Mock data until collections can be created and persisted. */
export function useCollections(): Collection[] {
  return mockCollections;
}
