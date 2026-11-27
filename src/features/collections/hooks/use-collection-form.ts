import { useEffect, useRef, useState } from 'react';

import type { IconName } from '@/components/ui';
import type { CollectionColor } from '@/theme';

import { DEFAULT_COLLECTION_ICON } from '../icons';
import type { Collection } from '../types';
import { findByName } from '../services/names';
import { DuplicateCollectionNameError, useCollections } from './use-collections';

/** State and behavior of the new-collection form. Only the name is required. */
export function useCollectionForm({ onSaved }: { onSaved: (collection: Collection) => void }) {
  const { collections, groups, addCollection, cancelWhenNextCreated } = useCollections();

  // Leaving without creating: whoever asked for the new collection gets nothing.
  useEffect(() => cancelWhenNextCreated, [cancelWhenNextCreated]);

  const [name, setName] = useState('');
  const [nameMissing, setNameMissing] = useState(false);
  /** Shown after a save attempt with a name another collection already uses. */
  const [nameTaken, setNameTaken] = useState(false);
  const [icon, setIcon] = useState<IconName>(DEFAULT_COLLECTION_ICON);
  const [color, setColor] = useState<CollectionColor>('purple');
  const [groupId, setGroupId] = useState<string | undefined>(undefined);

  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const savingNow = useRef(false);

  function changeName(value: string) {
    setName(value);
    if (value.trim()) setNameMissing(false);
    setNameTaken(false);
  }

  async function save() {
    if (savingNow.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameMissing(true);
      return;
    }
    if (findByName(collections, trimmed)) {
      setNameTaken(true);
      return;
    }
    savingNow.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      onSaved(await addCollection({ name: trimmed, icon, color, groupId }));
    } catch (error) {
      if (error instanceof DuplicateCollectionNameError) setNameTaken(true);
      else setSaveFailed(true);
    } finally {
      savingNow.current = false;
      setSaving(false);
    }
  }

  return {
    name,
    nameMissing,
    nameTaken,
    icon,
    color,
    groupId,
    /** The chosen group's name (user content), if any. */
    groupName: groups.find((group) => group.id === groupId)?.name,
    saveFailed,
    canSave: !saving,
    changeName,
    chooseIcon: setIcon,
    chooseColor: setColor,
    chooseGroup: setGroupId,
    save,
  };
}
