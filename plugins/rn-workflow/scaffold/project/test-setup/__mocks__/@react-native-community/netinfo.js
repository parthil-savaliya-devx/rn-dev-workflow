/* eslint-env jest */

// Manual mock for @react-native-community/netinfo, applied to every test (Jest
// resolves node_modules mocks from the root __mocks__/). Like the real module
// (src/internal/state.ts), a new listener hears the current state at once and
// `refresh()` re-reports it to the listener. Tests drive it with
// `NetInfo.__emit(state)` (the OS reporting a change), `__setState(state)`
// (the device changed, nobody told the app yet) and `__reset()`.
const ONLINE = { isConnected: true };

let listener;
let current = ONLINE;

const NetInfo = {
  addEventListener: jest.fn(cb => {
    listener = cb;
    cb(current);
    return jest.fn(); // unsubscribe
  }),
  fetch: jest.fn(() => Promise.resolve(current)),
  refresh: jest.fn(() => {
    if (listener) listener(current);
    return Promise.resolve(current);
  }),
  // Test helpers.
  __emit: state => {
    current = state;
    if (listener) listener(state);
  },
  __setState: state => {
    current = state;
  },
  __reset: () => {
    current = ONLINE;
    listener = undefined;
  },
};

module.exports = { __esModule: true, default: NetInfo, ...NetInfo };
