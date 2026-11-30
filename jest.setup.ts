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

// Swipeable link cards: Reanimated and its worklets runtime have no native module under Jest, so the
// swipeable is a plain View that keeps its props: tests fire its events, e.g.
// `fireEvent(swipeable, 'swipeableOpen', 'right')`, and check `swipeableClose` (the ref's close).
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  const swipeableClose = jest.fn();
  const Swipeable = React.forwardRef(
    ({ children, ...props }: { children?: unknown }, ref: unknown) => {
      React.useImperativeHandle(ref, () => ({
        close: swipeableClose,
        openLeft: jest.fn(),
        openRight: jest.fn(),
        reset: jest.fn(),
      }));
      return React.createElement(View, props, children);
    },
  );
  return {
    __esModule: true,
    default: Swipeable,
    SwipeDirection: { LEFT: 'left', RIGHT: 'right' },
    swipeableClose,
  };
});
// What the swipe actions' hint uses: no animation in tests.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    useAnimatedStyle: () => ({}),
    withTiming: (value: unknown) => value,
  };
});
