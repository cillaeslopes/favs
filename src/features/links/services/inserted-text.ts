/**
 * Text inserted by a single edit from `previous` to `next` (what was typed, pasted or picked
 * from a keyboard suggestion), found by trimming the common prefix and suffix. Empty when the
 * edit only deleted text.
 */
export function insertedText(previous: string, next: string): string {
  let start = 0
  const maxStart = Math.min(previous.length, next.length)
  while (start < maxStart && previous[start] === next[start]) {
    start++
  }

  let end = 0
  const maxEnd = Math.min(previous.length, next.length) - start
  while (
    end < maxEnd &&
    previous[previous.length - 1 - end] === next[next.length - 1 - end]
  ) {
    end++
  }

  return next.slice(start, next.length - end)
}
