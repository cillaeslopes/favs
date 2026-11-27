import { Directory, File, Paths } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';

const IMAGES_DIRECTORY = 'link-images';

/**
 * Opens the system photo picker (no permission needed on Android). Resolves with the picked
 * image's URI, or null if the user cancels. The URI points to a cache file: store it with
 * `storeLocalImage` before saving the link.
 */
export async function pickImageFromLibrary(): Promise<string | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/** True for images on the device (picked files), false for web URLs. */
export function isLocalImage(uri: string): boolean {
  return /^(file|content):/i.test(uri);
}

/**
 * Copies a picked image into the app's documents, which the system doesn't clear, and returns
 * the copy's URI. Rejects if the copy fails.
 */
export async function storeLocalImage(uri: string): Promise<string> {
  const directory = new Directory(Paths.document, IMAGES_DIRECTORY);
  directory.create({ idempotent: true, intermediates: true });

  const extension = /\.([a-z\d]{2,5})(?:[?#]|$)/i.exec(uri)?.[1]?.toLowerCase() ?? 'jpg';
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const destination = new File(directory, name);
  await new File(uri).copy(destination);
  return destination.uri;
}
