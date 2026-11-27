import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { createLink } from '../services/create-link';
import { loadLinks, saveLinks } from '../services/links-storage';
import type { NewLink, SavedLink } from '../types';

type LinksContextValue = {
  links: SavedLink[];
  /** Saves a new link at the top of the list and returns it. Rejects if storage fails. */
  addLink: (draft: NewLink) => Promise<SavedLink>;
};

const LinksContext = createContext<LinksContextValue | null>(null);

export type LinksProviderProps = {
  children: ReactNode;
  /** Links read from storage at startup (see `useStoredLinks`). */
  initialLinks: SavedLink[];
};

/** Saved links shared by every screen, persisted with AsyncStorage. */
export function LinksProvider({ children, initialLinks }: LinksProviderProps) {
  const [links, setLinks] = useState(initialLinks);

  async function addLink(draft: NewLink) {
    const link = createLink(draft);
    const next = [link, ...links];
    // Store first: the list only changes once the link is safe.
    await saveLinks(next);
    setLinks(next);
    return link;
  }

  return <LinksContext value={{ links, addLink }}>{children}</LinksContext>;
}

export function useLinks(): LinksContextValue {
  const context = use(LinksContext);
  if (!context) throw new Error('useLinks must be used inside <LinksProvider>.');
  return context;
}

/** Reads the saved links once. `null` until they're loaded: keep the splash screen up until then. */
export function useStoredLinks(): SavedLink[] | null {
  const [links, setLinks] = useState<SavedLink[] | null>(null);

  useEffect(() => {
    loadLinks().then(setLinks);
  }, []);

  return links;
}
