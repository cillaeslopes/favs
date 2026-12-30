import { useEffect, useRef, useState } from 'react'

import type { CollectionColor } from '@/theme'

import { DEFAULT_COLLECTION_ICON, type CollectionIconName } from '../icons'
import type { Collection } from '../types'
import { findByName } from '../services/names'
import { DuplicateCollectionNameError, useCollections } from './use-collections'

export type UseCollectionFormOptions = {
  /** Editing: the form starts with this collection's values and saves over it. */
  collection?: Collection
  onSaved: (collection: Collection) => void
}

/** State and behavior of the collection form (create or edit). Only the name is required. */
export function useCollectionForm({
  collection,
  onSaved,
}: UseCollectionFormOptions) {
  const {
    collections,
    groups,
    addCollection,
    updateCollection,
    cancelWhenNextCreated,
  } = useCollections()
  const editing = collection !== undefined

  // Leaving without creating: whoever asked for the new collection gets nothing. Editing never
  // fulfils that request, so it leaves it alone.
  useEffect(
    () => (editing ? undefined : cancelWhenNextCreated),
    [editing, cancelWhenNextCreated]
  )

  const [name, setName] = useState(collection?.name ?? '')
  const [nameMissing, setNameMissing] = useState(false)
  /** Shown after a save attempt with a name another collection already uses. */
  const [nameTaken, setNameTaken] = useState(false)
  const [icon, setIcon] = useState<CollectionIconName>(
    collection?.icon ?? DEFAULT_COLLECTION_ICON
  )
  const [color, setColor] = useState<CollectionColor>(
    collection?.color ?? 'purple'
  )
  // A group that no longer exists counts as none.
  const [groupId, setGroupId] = useState<string | undefined>(() =>
    groups.some(group => group.id === collection?.groupId) ?
      collection?.groupId
    : undefined
  )

  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const savingNow = useRef(false)

  function changeName(value: string) {
    setName(value)
    if (value.trim()) {
      setNameMissing(false)
    }
    setNameTaken(false)
  }

  async function save() {
    if (savingNow.current) {
      return
    }
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      return
    }
    // Keeping its own name (or changing only its case) isn't a clash.
    const others = collections.filter(item => item.id !== collection?.id)
    if (findByName(others, trimmed)) {
      setNameTaken(true)
      return
    }
    savingNow.current = true
    setSaving(true)
    setSaveFailed(false)
    try {
      const draft = { name: trimmed, icon, color, groupId }
      onSaved(
        await (collection ?
          updateCollection(collection.id, draft)
        : addCollection(draft))
      )
    } catch (error) {
      if (error instanceof DuplicateCollectionNameError) {
        setNameTaken(true)
      } else {
        setSaveFailed(true)
      }
    } finally {
      savingNow.current = false
      setSaving(false)
    }
  }

  return {
    editing,
    name,
    nameMissing,
    nameTaken,
    icon,
    color,
    groupId,
    /** The chosen group's name (user content), if any. */
    groupName: groups.find(group => group.id === groupId)?.name,
    saveFailed,
    canSave: !saving,
    changeName,
    chooseIcon: setIcon,
    chooseColor: setColor,
    chooseGroup: setGroupId,
    save,
  }
}
