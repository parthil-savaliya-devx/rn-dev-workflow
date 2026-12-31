/* eslint-env jest */

// Jest manual mock for react-native-worklets: worklets run synchronously on
// the JS thread.
module.exports = {
  runOnUI: fn => fn,
  scheduleOnUI: (fn, ...args) => fn(...args),
  runOnJS: fn => fn,
  scheduleOnRN: (fn, ...args) => fn(...args),
  createWorkletRuntime: () => ({}),
  runOnRuntime: () => () => {},
};
