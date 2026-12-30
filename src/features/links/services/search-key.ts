/** Key for searching: case and accents don't count, so "cafe" finds "Café". */
export function searchKey(text: string): string {
  // Guarded in case the JS engine lacks `normalize`.
  const decomposed =
    typeof text.normalize === 'function' ? text.normalize('NFD') : text
  return decomposed.replace(/[̀-ͯ]/g, '').toLowerCase()
}
