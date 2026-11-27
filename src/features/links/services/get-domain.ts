/** Display domain of a URL, without `www.` (e.g. `reactnative.dev`). Falls back to the input. */
export function getDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname ? hostname.replace(/^www\./i, '') : url;
  } catch {
    return url;
  }
}
