# 0006 — Exporting and importing links

- **Status:** superseded by 0014
- **Date:** 2026-11-27

## Context

Users want to move links between devices or keep a copy outside the app. Links live only in
AsyncStorage (0004), and collections are stored apart from them (0005). The app runs in Expo Go,
so only bundled native modules are available.

## Decision

- **Format:** a `.fav` file (e.g. `favs-links-2026-11-27.fav`) holding a JSON array of links. Each entry has `url`, `title`, `tags` and `createdAt`, plus
  `imageUrl` (web images only) and, when the link is in collections, `collections`: a list of
  `{ name, icon, color, group? }`. Collections are described by name, not id, so a file can be
  imported into any install. Ids, star colors and images stored on the device aren't exported:
  they mean nothing elsewhere.

  ```json
  [
    {
      "url": "https://example.com/bread",
      "title": "Bread",
      "tags": ["baking"],
      "createdAt": "2026-11-20T09:00:00.000Z",
      "imageUrl": "https://example.com/bread.jpg",
      "collections": [
        {
          "name": "Recipes",
          "icon": "restaurant",
          "color": "red",
          "group": "Weekend"
        }
      ]
    }
  ]
  ```

- **Export:** the user picks links (directly, or a whole collection's) in a sheet on Home. The
  file is written to the cache with `expo-file-system` and handed to the system share sheet with
  `expo-sharing`, from where it can be saved to Files or a drive, or sent. It's shared as
  `application/octet-stream`, not JSON, so apps that save it don't add `.json` to the name.
- **The `.fav` extension only names the file.** Android can't be told to open `.fav` files with
  Favs from Expo Go: that takes an intent filter in the app's own manifest (a development build),
  and even then Android matches files by MIME type, while files from Files, Downloads or a drive
  usually arrive as `content://` URIs without a name to match. Registering Favs as a share target
  (the `expo-sharing` plugin) is the reliable route, if the app moves to a development build.
- **Import:** `File.pickFileAsync` from `expo-file-system` opens the system file picker and reads
  the picked file where it is (Storage Access Framework), with no copy. Any file type can be
  picked: Android doesn't label JSON reliably, so the contents are validated instead. Reading is
  defensive, like storage: a byte order mark is ignored, entries without a web URL are skipped,
  bad fields are dropped or defaulted, and a list with no usable link is reported as not an
  export. (`expo-document-picker` was used first and dropped: the file system's own picker
  needs one module less.)
- **Merging:** a link whose URL is already saved (or repeated in the file) is skipped. Collections
  are matched by name (`nameKey`, 0005). Existing ones are reused as they are; missing ones are
  created with the file's icon, color and group (found or created by name). Collections are
  written first, then the links, each in one write.
- `expo-sharing`'s config plugin isn't added: it only configures receiving shares from other apps.

## Consequences

- The file is the contract: changing it means staying able to read older files.
- If writing the links fails after the collections were written, the new collections stay, empty.
- Images picked from the device aren't carried over: imported links show a web image or a star.
