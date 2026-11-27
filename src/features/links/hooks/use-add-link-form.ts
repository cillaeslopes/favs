import { useEffect, useRef, useState } from 'react';

import { fetchLinkMetadata } from '../services/fetch-link-metadata';
import { insertedText } from '../services/inserted-text';
import { normalizeUrl } from '../services/normalize-url';
import type { LinkMetadata, SavedLink } from '../types';
import { useLinks } from './use-links';

export type MetadataStatus = 'idle' | 'loading' | 'loaded' | 'failed';

/**
 * State and behavior of the add-link form.
 *
 * - Pasting a link, leaving the link field or submitting it loads the page's title and image.
 * - The title stays editable: a title the user changed is kept when the link changes, an
 *   untouched one follows the newly loaded page. The image comes from the page (not editable yet).
 * - The title is required, but an empty title falls back to the page title.
 */
export function useAddLinkForm({ onSaved }: { onSaved: (link: SavedLink) => void }) {
  const { addLink } = useLinks();

  const [url, setUrl] = useState('');
  const [urlInvalid, setUrlInvalid] = useState(false);
  const [title, setTitle] = useState('');
  const [titleMissing, setTitleMissing] = useState(false);

  const [status, setStatus] = useState<MetadataStatus>('idle');
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<LinkMetadata>({});
  const request = useRef<AbortController | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const savingNow = useRef(false);

  // Don't update state after the screen closes.
  useEffect(() => () => request.current?.abort(), []);

  /** Loads the page at the link field's current value. */
  function loadMetadata() {
    void load(url);
  }

  async function load(value: string) {
    const normalized = normalizeUrl(value);
    if (!normalized) {
      setUrlInvalid(value.trim() !== '');
      return;
    }
    setUrlInvalid(false);
    setUrl(normalized);
    if (normalized === loadedUrl) return;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoadedUrl(normalized);
    setStatus('loading');

    let next: LinkMetadata = {};
    try {
      next = await fetchLinkMetadata(normalized, controller.signal);
    } catch {
      if (controller.signal.aborted) return;
    }
    if (controller.signal.aborted) return;

    // `metadata` still holds the previous page's values: fields equal to them are untouched.
    setTitle((current) => (isUntouched(current, metadata.title) ? (next.title ?? '') : current));
    setMetadata(next);
    setStatus(next.title || next.imageUrl ? 'loaded' : 'failed');
    if (next.title) setTitleMissing(false);
  }

  function changeUrl(value: string) {
    // A whole link inserted at once was pasted (or picked from the clipboard suggestion): load it
    // right away. Typing, or keys like `.com`, insert fragments and wait for blur or submit.
    const pasted = normalizeUrl(insertedText(url, value)) !== null;
    setUrl(value);
    setUrlInvalid(false);
    if (pasted) void load(value);
  }

  function changeTitle(value: string) {
    setTitle(value);
    if (value.trim()) setTitleMissing(false);
  }

  /** An emptied title goes back to the page title. */
  function restoreTitleIfEmpty() {
    if (!title.trim()) setTitle(metadata.title ?? '');
  }

  async function save() {
    if (savingNow.current) return;
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setUrlInvalid(true);
      return;
    }
    if (normalized !== loadedUrl) {
      // The link changed since the last load: show its details before saving.
      void load(url);
      return;
    }

    const finalTitle = title.trim() || metadata.title;
    if (!finalTitle) {
      setTitleMissing(true);
      return;
    }

    savingNow.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      const link = await addLink({
        url: normalized,
        title: finalTitle,
        imageUrl: metadata.imageUrl,
      });
      onSaved(link);
    } catch {
      setSaveFailed(true);
    } finally {
      savingNow.current = false;
      setSaving(false);
    }
  }

  return {
    url,
    title,
    /** The page's image, previewed and saved with the link. */
    imageUrl: metadata.imageUrl,
    /** What an empty title falls back to. */
    linkTitle: metadata.title,
    status,
    urlInvalid,
    titleMissing,
    /** Storing the link failed: the form keeps its values so the user can try again. */
    saveFailed,
    canSave: status !== 'loading' && !saving,
    changeUrl,
    changeTitle,
    loadMetadata,
    restoreTitleIfEmpty,
    save,
  };
}

function isUntouched(current: string, previousLoaded: string | undefined): boolean {
  return current.trim() === '' || current === previousLoaded;
}
