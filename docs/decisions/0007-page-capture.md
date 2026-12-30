# 0007 — A page screenshot as a link's image

- **Status:** superseded by 0013
- **Date:** 2026-11-28

## Context

Many pages have no Open Graph image, or one that doesn't say much. Users want to use a picture
of the page itself as the link's image. The app runs in Expo Go, so only bundled native modules
are available, and links are personal: sending them to a third party has a privacy cost.

## Decision

- **On the device, not a screenshot service.** The page loads in `react-native-webview`, is
  captured with `react-native-view-shot` (`captureRef`) and cropped with
  `expo-image-manipulator`. All three are bundled in Expo Go. Remote screenshot APIs were left
  out: they would send every captured URL to a third party, and need a key or have rate limits.
- **Screenshot first, then crop.** The user doesn't browse the page. It loads in a WebView the
  size of the screen, behind a "taking a screenshot" message, and is captured
  `SCREENSHOT_SETTLE_MS` (1.5 s) after it finishes loading, so late fonts and images have time to
  draw. The screenshot then shows as large as fits, with a square crop area over it: drag it to
  move, drag its corner to resize (down to a quarter of the shorter side). It starts as the
  largest square, at the top of the page. Screen readers resize it (adjustable) and move it with
  actions. The geometry is pure functions in `crop-square.ts`.
- **Square images.** Crops are 1:1, the shape of the link cards' thumbnails. The form's preview
  stays 1.91:1 (the Open Graph shape), so it shows a crop's middle band.
- **Android needs a real view to capture.** The WebView is wrapped in a `View` with
  `collapsable={false}`, which is what gets captured (view-shot's documented requirement for
  WebView on Android). The page is covered by the message, not hidden or moved off screen, so
  Android still draws it.
- **Lossless until the end.** The screenshot is a PNG; only the crop is saved as JPEG. The crop
  square is chosen in the shown image's units and converted to the image's pixels
  (`toPixelCrop`), using the size the manipulator reports for the screenshot.
- **Stored like a picked photo.** The crop is a cache file. The form treats it as a device image,
  so `storeLocalImage` copies it into the app's documents on save (0004's local images), and it
  isn't exported (0006).
- The option appears in the image sheet once a page has loaded, and screenshots that page.

## Consequences

- Three native dependencies; all must stay in the Expo Go set for the SDK in use.
- Under Jest, the WebView and `captureRef` are mocked in `jest.setup.ts`. Form tests mock the
  capture service (`captureView`, `cropSquare`) and set the settle delay to 0.
- The screenshot is the top of the page as a phone shows it, not the full page. Pages that load
  slowly may be captured half-drawn; pages that block embedding, need a login the WebView doesn't
  have, or draw with layers the capture can't read may come out wrong or blank. The user sees the
  screenshot before cropping and can take it again.
