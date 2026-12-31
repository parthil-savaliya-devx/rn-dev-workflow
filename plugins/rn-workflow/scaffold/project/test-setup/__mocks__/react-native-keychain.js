/* eslint-env jest */

// Jest manual mock for react-native-keychain (applied automatically from the
// root __mocks__/): an in-memory keychain keyed by `service`, resolving the way
// the native module does — a write returns its service, a read of nothing is
// `false`, a reset returns `true`. Failure paths (a device without a hardware
// keystore) are injected per test with `mockRejectedValueOnce`.
const items = new Map();

const ACCESSIBLE = {
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY:
    'AccessibleAfterFirstUnlockThisDeviceOnly',
};

const SECURITY_LEVEL = { SECURE_SOFTWARE: 0, SECURE_HARDWARE: 1, ANY: 2 };

const setGenericPassword = jest.fn((username, password, options = {}) => {
  const service = options.service ?? '';
  items.set(service, { username, password });
  return Promise.resolve({ service, storage: 'KeystoreAESGCM_NoAuth' });
});

const getGenericPassword = jest.fn((options = {}) => {
  const service = options.service ?? '';
  const item = items.get(service);
  return Promise.resolve(
    item ? { ...item, service, storage: 'KeystoreAESGCM_NoAuth' } : false,
  );
});

const resetGenericPassword = jest.fn((options = {}) => {
  items.delete(options.service ?? '');
  return Promise.resolve(true);
});

module.exports = {
  __esModule: true,
  ACCESSIBLE,
  SECURITY_LEVEL,
  setGenericPassword,
  getGenericPassword,
  resetGenericPassword,
  // Test-only: empty the in-memory keychain between tests.
  __reset: () => items.clear(),
};
