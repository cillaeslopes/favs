/** A version of the app: the name users see (`version` in app.json) and the build number. */
export type AppVersion = {
  name: string;
  /** Android's versionCode, raised by EAS on every build. Null when unknown (Expo Go). */
  build: number | null;
};

/** The newest published build, as described by `latest.json`. */
export type LatestVersion = {
  name: string;
  build: number;
  /** Direct download of the APK. */
  url: string;
};

/**
 * - `latest`: the installed build is the newest (or newer).
 * - `outdated`: a newer build can be downloaded.
 * - `unknown`: the installed build isn't known (Expo Go), so there's nothing to compare.
 */
export type UpdateStatus = 'latest' | 'outdated' | 'unknown';
