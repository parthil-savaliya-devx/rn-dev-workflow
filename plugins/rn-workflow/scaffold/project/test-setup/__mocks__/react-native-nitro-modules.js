/* eslint-env jest */

// Jest manual mock for react-native-nitro-modules (applied automatically from
// the root __mocks__/). The real package looks up its native TurboModule when
// it is imported, which throws in Jest. With it stubbed, react-native-mmkv
// loads and — as its README says — hands tests its own in-memory mock from
// createMMKV(). No test calls Nitro itself.
module.exports = {
  NitroModules: {},
};
