import { useEffect, useRef, useState } from 'react'

import { fetchLinkMetadata } from '../services/fetch-link-metadata'
import { insertedText } from '../services/inserted-text'
import { isLocalImage, storeLocalImage } from '../services/link-image'
import { normalizeUrl } from '../services/normalize-url'
import {
  pickPlaceholderColor,
  placeholderColorOf,
} from '../services/placeholder-color'
import type { LinkMetadata, SavedLink } from '../types'
import { useLinks } from './use-links'

export type MetadataStatus = 'idle' | 'loading' | 'loaded' | 'failed'

/** Follow the loaded page's image, or use the user's choice (`uri` undefined = no image). */
type ImageChoice =
  { kind: 'page' } | { kind: 'chosen'; uri: string | undefined }

export type UseLinkFormOptions = {
  /** The link to edit. Omit to add a new one. */
  link?: SavedLink
  /** Adding: collections the new link starts in (e.g. the one it's added from). */
  initialCollectionIds?: readonly string[]
  onSaved: (link: SavedLink) => void
}

/**
 * State and behavior of the link form, to add a link or edit one.
 *
 * - Pasting a link, leaving the link field or submitting it loads the page's title and image.
 * - The title stays editable: a title the user changed is kept when the link changes, an
 *   untouched one follows the newly loaded page.
 * - The image area appears once a link has loaded. The image is the page's, unless the user
 *   picks one (a web image link or a photo from the device) or removes it: their choice wins over
 *   any page loaded later. Without an image, a star in a random color is shown.
 * - The title is required, but an empty title falls back to the page title.
 * - Editing starts from the saved link as if its page had just loaded: its title and image are
 *   what an empty title falls back to and what a newly loaded page replaces.
 */
export function useLinkForm({
  link,
  initialCollectionIds = [],
  onSaved,
}: UseLinkFormOptions) {
  const { addLink, updateLink } = useLinks()

  const [url, setUrl] = useState(link?.url ?? '')
  const [urlInvalid, setUrlInvalid] = useState(false)
  const [title, setTitle] = useState(link?.title ?? '')
  const [titleMissing, setTitleMissing] = useState(false)

  const [status, setStatus] = useState<MetadataStatus>(link ? 'loaded' : 'idle')
  const [loadedUrl, setLoadedUrl] = useState<string | null>(link?.url ?? null)
  const [metadata, setMetadata] = useState<LinkMetadata>(
    link ? { title: link.title, imageUrl: link.imageUrl } : {}
  )
  /** A link finished loading at least once (even without details): the image area can show. */
  const [linkLoaded, setLinkLoaded] = useState(link !== undefined)
  const request = useRef<AbortController | null>(null)

  /** The user's image choice. It wins over any page's image, including "no image". */
  const [imageChoice, setImageChoice] = useState<ImageChoice>({ kind: 'page' })
  const image =
    imageChoice.kind === 'page' ? metadata.imageUrl : imageChoice.uri
  const [collectionIds, setCollectionIds] = useState<string[]>(
    () => link?.collectionIds ?? [...initialCollectionIds]
  )
  const [tags, setTags] = useState<string[]>(link?.tags ?? [])
  const [placeholderColor] = useState(() =>
    link ? placeholderColorOf(link) : pickPlaceholderColor()
  )

  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const savingNow = useRef(false)

  // Don't update state after the screen closes.
  useEffect(() => () => request.current?.abort(), [])

  /** Loads the page at the link field's current value. */
  function loadMetadata() {
    void load(url)
  }

  async function load(value: string) {
    const normalized = normalizeUrl(value)
    if (!normalized) {
      setUrlInvalid(value.trim() !== '')
      return
    }
    setUrlInvalid(false)
    setUrl(normalized)
    if (normalized === loadedUrl) {
      return
    }

    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoadedUrl(normalized)
    setStatus('loading')

    let next: LinkMetadata = {}
    try {
      next = await fetchLinkMetadata(normalized, controller.signal)
    } catch {
      if (controller.signal.aborted) {
        return
      }
    }
    if (controller.signal.aborted) {
      return
    }

    // `metadata` still holds the previous page's values: fields equal to them are untouched.
    setTitle(current =>
      isUntouched(current, metadata.title) ? (next.title ?? '') : current
    )
    setMetadata(next)
    setStatus(next.title || next.imageUrl ? 'loaded' : 'failed')
    setLinkLoaded(true)
    if (next.title) {
      setTitleMissing(false)
    }
  }

  function changeUrl(value: string) {
    // A whole link inserted at once was pasted (or picked from the clipboard suggestion): load it
    // right away. Typing, or keys like `.com`, insert fragments and wait for blur or submit.
    const pasted = normalizeUrl(insertedText(url, value)) !== null
    setUrl(value)
    setUrlInvalid(false)
    if (pasted) {
      void load(value)
    }
  }

  function changeTitle(value: string) {
    setTitle(value)
    if (value.trim()) {
      setTitleMissing(false)
    }
  }

  /** Uses a web image link typed by the user. Returns false if it isn't a valid link. */
  function chooseImageLink(value: string): boolean {
    const normalized = normalizeUrl(value)
    if (normalized) {
      setImageChoice({ kind: 'chosen', uri: normalized })
    }
    return normalized !== null
  }

  /**
   * Uses an image file on the device: a picked photo or a capture of the page (a cache file,
   * copied to the app on save).
   */
  function chooseDeviceImage(uri: string) {
    setImageChoice({ kind: 'chosen', uri })
  }

  /** Saves the link without an image: the star placeholder is shown instead. */
  function removeImage() {
    setImageChoice({ kind: 'chosen', uri: undefined })
  }

  /** Takes the link out of a collection (applied on save). */
  function removeCollection(id: string) {
    setCollectionIds(current => current.filter(item => item !== id))
  }

  /** Takes a tag off the link (applied on save). */
  function removeTag(tag: string) {
    setTags(current => current.filter(item => item !== tag))
  }

  /** An emptied title goes back to the page title. */
  function restoreTitleIfEmpty() {
    if (!title.trim()) {
      setTitle(metadata.title ?? '')
    }
  }

  async function save() {
    if (savingNow.current) {
      return
    }
    const normalized = normalizeUrl(url)
    if (!normalized) {
      setUrlInvalid(true)
      return
    }
    if (normalized !== loadedUrl) {
      // The link changed since the last load: show its details before saving.
      void load(url)
      return
    }

    const finalTitle = title.trim() || metadata.title
    if (!finalTitle) {
      setTitleMissing(true)
      return
    }

    savingNow.current = true
    setSaving(true)
    setSaveFailed(false)
    try {
      // A newly picked file lives in a cache the system may clear: keep a copy with the app's data.
      // The saved link's own image is already stored.
      const imageUrl =
        image && image !== link?.imageUrl && isLocalImage(image) ?
          await storeLocalImage(image)
        : image
      const draft = {
        url: normalized,
        title: finalTitle,
        imageUrl,
        placeholderColor,
        collectionIds,
        tags,
      }
      onSaved(link ? await updateLink(link.id, draft) : await addLink(draft))
    } catch {
      setSaveFailed(true)
    } finally {
      savingNow.current = false
      setSaving(false)
    }
  }

  return {
    url,
    title,
    /** Image previewed and saved with the link: the user's choice, else the page's. */
    imageUrl: image,
    /** Collections the link is (or will be, on save) in. */
    collectionIds,
    chooseCollections: setCollectionIds,
    removeCollection,
    /** Tags the link has (or will have, on save). */
    tags,
    chooseTags: setTags,
    removeTag,
    /** Star color shown (and saved) for when the link has no image. */
    placeholderColor,
    /** What an empty title falls back to. */
    linkTitle: metadata.title,
    /** The page last loaded (or being loaded), which a capture shows. */
    pageUrl: loadedUrl ?? undefined,
    status,
    linkLoaded,
    urlInvalid,
    titleMissing,
    /** Storing the link failed: the form keeps its values so the user can try again. */
    saveFailed,
    canSave: status !== 'loading' && !saving,
    changeUrl,
    changeTitle,
    loadMetadata,
    restoreTitleIfEmpty,
    chooseImageLink,
    chooseDeviceImage,
    removeImage,
    save,
  }
}

function isUntouched(
  current: string,
  previousLoaded: string | undefined
): boolean {
  return current.trim() === '' || current === previousLoaded
}
