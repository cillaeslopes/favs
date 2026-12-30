import { useEffect, useState } from 'react'
import { BackHandler } from 'react-native'

/**
 * Multi-selection of items by id, with a selection mode that can be on with nothing selected
 * (e.g. right after the user taps "Select").
 */
export function useSelection() {
  const [active, setActive] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  /** Enters selection mode, optionally selecting a first item (e.g. on long press). */
  function start(id?: string) {
    setActive(true)
    setSelected(id === undefined ? new Set() : new Set([id]))
  }

  /** Leaves selection mode and clears the selection. */
  function clear() {
    setActive(false)
    setSelected(new Set())
  }

  function toggle(id: string) {
    setSelected(current => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function selectAll(ids: readonly string[]) {
    setSelected(new Set(ids))
  }

  return {
    active,
    selected,
    count: selected.size,
    isSelected: (id: string) => selected.has(id),
    start,
    clear,
    toggle,
    selectAll,
  }
}

/** While selecting, the Android back button leaves selection mode instead of the screen. */
export function useLeaveSelectionOnBack(selection: {
  active: boolean
  clear: () => void
}) {
  const { active, clear } = selection
  useEffect(() => {
    if (!active) {
      return
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        clear()
        return true
      }
    )
    return () => subscription.remove()
  }, [active, clear])
}
