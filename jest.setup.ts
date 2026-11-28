// AsyncStorage has no native module under Jest: use the package's official in-memory mock.
// https://react-native-async-storage.github.io/async-storage/docs/advanced/jest
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// The WebView has no native module under Jest: a plain View that keeps its props, so tests can
// fire its events (`fireEvent(webView, 'loadEnd')`) and read its `source`.
jest.mock('react-native-webview', () => {
  const { View } = require('react-native');
  return { WebView: View, default: View };
});

// Capturing a view needs the native module: tests set what `captureRef` resolves with.
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn() }));
