/* eslint-env jest */

// Manual mock for react-native-permissions, applied to every test (Jest
// resolves node_modules mocks from the root __mocks__/). It mirrors the real
// export surface (src/index.ts), so a test drives the permission state with
// `check.mockResolvedValue(RESULTS.BLOCKED)` and friends.
//
// RESULTS and PERMISSIONS copy the real frozen constants: the service compares
// against them, so a drifted copy would pass tests while the app misreads every
// status.

const RESULTS = Object.freeze({
  UNAVAILABLE: 'unavailable',
  BLOCKED: 'blocked',
  DENIED: 'denied',
  GRANTED: 'granted',
  LIMITED: 'limited',
});

const PERMISSIONS = Object.freeze({
  ANDROID: {
    ACCESS_COARSE_LOCATION: 'android.permission.ACCESS_COARSE_LOCATION',
    ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
  },
  IOS: {
    LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE',
  },
});

// `check` defaults to DENIED (never asked, askable): the first-launch state, so
// a test that sets no status starts from reality rather than a silent grant.
// `request` defaults to GRANTED; `checkMultiple` / `requestMultiple` resolve
// `{}` (the service reads a missing key as denied) — set them per test.
//
// FIDELITY: on Android the real `check` / `checkMultiple` resolve only granted /
// denied / unavailable. They can't report `blocked` (that needs an Activity for
// `shouldShowRequestPermissionRationale`); only `request` / `requestMultiple`
// can. A test that makes `checkMultiple` resolve `blocked` asserts a state
// Android never produces — drive Android "blocked" through `requestMultiple`.
const check = jest.fn(() => Promise.resolve(RESULTS.DENIED));
const request = jest.fn(() => Promise.resolve(RESULTS.GRANTED));
const checkMultiple = jest.fn(() => Promise.resolve({}));
const requestMultiple = jest.fn(() => Promise.resolve({}));
const openSettings = jest.fn(() => Promise.resolve());
const checkNotifications = jest.fn(() =>
  Promise.resolve({ status: RESULTS.DENIED, settings: {} }),
);
const requestNotifications = jest.fn(() =>
  Promise.resolve({ status: RESULTS.GRANTED, settings: {} }),
);
const checkLocationAccuracy = jest.fn(() => Promise.resolve('full'));
const requestLocationAccuracy = jest.fn(() => Promise.resolve('full'));
const canScheduleExactAlarms = jest.fn(() => Promise.resolve(true));
const canUseFullScreenIntent = jest.fn(() => Promise.resolve(true));
const openContactPicker = jest.fn(() => Promise.resolve(null));
const openPhotoPicker = jest.fn(() => Promise.resolve([]));

// Test helper (not part of the real module): restores the default statuses AND
// clears call history, so a status set in one test can't leak into the next
// through this module-level mock.
const __reset = () => {
  check.mockReset().mockResolvedValue(RESULTS.DENIED);
  request.mockReset().mockResolvedValue(RESULTS.GRANTED);
  checkMultiple.mockReset().mockResolvedValue({});
  requestMultiple.mockReset().mockResolvedValue({});
  openSettings.mockReset().mockResolvedValue(undefined);
};

const methods = {
  canScheduleExactAlarms,
  canUseFullScreenIntent,
  check,
  checkLocationAccuracy,
  checkMultiple,
  checkNotifications,
  openContactPicker,
  openPhotoPicker,
  openSettings,
  request,
  requestLocationAccuracy,
  requestMultiple,
  requestNotifications,
};

module.exports = {
  __esModule: true,
  RESULTS,
  PERMISSIONS,
  ...methods,
  __reset,
  default: { PERMISSIONS, RESULTS, ...methods },
};
