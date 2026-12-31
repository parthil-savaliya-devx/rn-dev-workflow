/* eslint-env jest */

// Stand-ins for native modules Jest doesn't have (tech-dna §14). Each one
// applies only when its library is installed. Packages with a file in the root
// __mocks__/ (Reanimated, worklets, Keychain, permissions …) need nothing here.
// A test that needs different behaviour overrides these with its own jest.mock.

const has = name => {
  try {
    require.resolve(name);
    return true;
  } catch {
    return false;
  }
};

// Must load before anything that imports the library.
if (has('react-native-gesture-handler')) {
  require('react-native-gesture-handler/jestSetup');
}

// FlashList measures natively; its own setup gives fixed sizes so rows render.
if (has('@shopify/flash-list')) {
  require('@shopify/flash-list/jestSetup');
}

// The library's own mock: children render at once, with zero insets.
if (has('react-native-safe-area-context')) {
  jest.mock(
    'react-native-safe-area-context',
    () => require('react-native-safe-area-context/jest/mock').default,
  );
}

if (has('react-native-keyboard-controller')) {
  jest.mock('react-native-keyboard-controller', () => {
    const { createElement } = require('react');
    const { ScrollView, View } = require('react-native');
    return {
      __esModule: true,
      KeyboardProvider: ({ children }) => children,
      KeyboardAvoidingView: ({ children }) => children,
      KeyboardAwareScrollView: props => createElement(ScrollView, props),
      KeyboardStickyView: ({ offset: _offset, enabled: _enabled, ...props }) =>
        createElement(View, props),
      KeyboardController: {
        setInputMode: jest.fn(),
        setDefaultMode: jest.fn(),
        dismiss: jest.fn(),
      },
      useKeyboardHandler: () => {},
      // The keyboard closed; a test that needs it open spies on this.
      useKeyboardState: selector => {
        const state = { isVisible: false, height: 0, duration: 0 };
        return selector ? selector(state) : state;
      },
      useReanimatedKeyboardAnimation: () => ({
        height: { value: 0 },
        progress: { value: 0 },
      }),
    };
  });
}

// react-native-config reads the native build's .env values; Jest has none.
if (has('react-native-config')) {
  jest.mock('react-native-config', () => ({
    __esModule: true,
    // <FILL IN — one line per env key a test needs>
    default: { APP_ENV: 'dev', API_BASE_URL: '' },
  }));
}

// Under Jest existsMMKV says true for any id, which reads as "a store file is
// already there". A first launch has none.
if (has('react-native-mmkv')) {
  jest.mock('react-native-mmkv', () => ({
    ...jest.requireActual('react-native-mmkv'),
    existsMMKV: jest.fn(() => false),
  }));
}

if (has('@react-native-firebase/app')) {
  jest.mock('@react-native-firebase/app', () => ({
    __esModule: true,
    getApp: () => ({ options: { projectId: 'test' } }),
  }));
}
if (has('@react-native-firebase/remote-config')) {
  jest.mock('@react-native-firebase/remote-config', () => ({
    __esModule: true,
    getRemoteConfig: () => ({}),
    getValue: () => ({
      asString: () => '',
      asNumber: () => 0,
      asBoolean: () => false,
      getSource: () => 'static',
    }),
    ensureInitialized: jest.fn(async () => {}),
    fetchAndActivate: jest.fn(async () => true),
    activate: jest.fn(async () => true),
    onConfigUpdate: jest.fn(() => () => {}),
  }));
}
if (has('@react-native-firebase/analytics')) {
  jest.mock('@react-native-firebase/analytics', () => ({
    __esModule: true,
    getAnalytics: () => ({}),
    logEvent: jest.fn(),
    setUserId: jest.fn(),
    setAnalyticsCollectionEnabled: jest.fn(),
  }));
}
if (has('@react-native-firebase/messaging')) {
  jest.mock('@react-native-firebase/messaging', () => ({
    __esModule: true,
    getMessaging: () => ({}),
    getToken: jest.fn(async () => 'push-token'),
    onTokenRefresh: jest.fn(() => () => {}),
  }));
}

// React Native installs these as globals; Node has none. A one-tick timer
// stands in, so fake timers drive it like any other.
global.requestIdleCallback = callback =>
  setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 1);
global.cancelIdleCallback = handle => clearTimeout(handle);

// React Query keeps a `gcTime` timer for every unused query, which holds Jest
// open for minutes after the last test. unref() lets the process exit.
if (has('@tanstack/react-query')) {
  require('@tanstack/react-query').timeoutManager?.setTimeoutProvider({
    setTimeout: (callback, ms) => setTimeout(callback, ms).unref(),
    clearTimeout: timeout => clearTimeout(timeout),
    setInterval: (callback, ms) => setInterval(callback, ms).unref(),
    clearInterval: interval => clearInterval(interval),
  });
}
