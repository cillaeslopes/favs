const PARTS = 3

/**
 * The id an item saved on the phone gets in the account, in the format the API uses (24 hex
 * digits). It's always the same for the same user and item, so sending the item again, when an
 * answer got lost, replaces it instead of saving it twice.
 */
export function accountId(
  uid: string,
  type: 'group' | 'collection' | 'link',
  localId: string
): string {
  const text = `${uid}/${type}/${localId}`
  return Array.from({ length: PARTS }, (_, part) =>
    hash(text, part).toString(16).padStart(8, '0')
  ).join('')
}

/** 32-bit MurmurHash3-style hash. Not for security: it only spreads the ids. */
function hash(text: string, seed: number): number {
  let h = Math.imul(seed + 1, 0x9e3779b1)
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 0xcc9e2d51)
    h = (h << 13) | (h >>> 19)
    h = (Math.imul(h, 5) + 0xe6546b64) | 0
  }
  h ^= text.length
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
