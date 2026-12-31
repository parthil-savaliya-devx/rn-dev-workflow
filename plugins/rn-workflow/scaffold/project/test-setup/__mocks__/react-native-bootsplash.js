/* eslint-env jest */

// Jest manual mock for react-native-bootsplash (applied automatically from the
// root __mocks__/) — the library README's own mock. No native splash in Jest:
// `hide` resolves like a successful fade, and nothing is ever visible.
module.exports = {
  __esModule: true,
  hide: jest.fn(() => Promise.resolve()),
  isVisible: jest.fn(() => false),
  useHideAnimation: jest.fn(() => ({
    container: {},
    logo: { source: 0 },
    brand: { source: 0 },
  })),
};
