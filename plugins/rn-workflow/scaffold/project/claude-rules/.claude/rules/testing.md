---
paths:
  - '__tests__/**'
  - '__mocks__/**'
  - 'jest.setup.js'
  - 'jest.config.js'
---

# Jest / React Native Testing Library facts

Each cost a failed run to find. The rules themselves are in tech-dna §14.

- **Native mocks have one home:** `jest.setup.js` and root `__mocks__/`. Mock a new native library there, not in each test.
- **Pin the window for size assertions** — the scale functions read it at call time: `jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height, scale, fontScale })` + `afterEach(() => jest.restoreAllMocks())`.
- **Jest's window reports `fontScale: 2`** — a component that branches on it runs its large-text branch by default; pin `fontScale: 1` for the normal case.
- **`Platform.select` always takes `ios`.** To test an Android branch, read `Platform.OS` at render and `jest.replaceProperty(Platform, 'OS', 'android')`.
- **Root `__mocks__/` packages:** declare `jest.mock('<package>')` (no factory) whenever a test reads the mock through `jest.requireMock`, or the two get different instances and "does not …" assertions pass vacuously.
- **Rendering inside `jest.isolateModules`:** require React, `@testing-library/react-native/pure`, any provider and the component inside the same registry; unmount by hand in `afterEach`.
- **The Reanimated mock** settles every animation at once and calls callbacks with `true` even when replaced — don't trust it for cancel races. It ignores `reduceMotion`, so assert the call's arguments.
- **Chained timers** are scheduled by the re-render after each stage: advance one stage per `act`. A state set after an awaited promise needs `await act(async () => {})`.
- **`requestAnimationFrame` is a 0 ms timer** — step frames with `jest.advanceTimersToNextTimer()` inside `act`.
- **Shared preset mocks** (`TextInput.prototype.focus`, `AccessibilityInfo.announceForAccessibility`) need `mockClear()` per test.
- **Navigators:** `freezeOnBlur` freezes on a 0 ms timer — fake timers + `act(() => jest.runOnlyPendingTimers())` after each tab press.
- **FlashList v2:** list it in `transformIgnorePatterns` and import `@shopify/flash-list/jestSetup`.
- **`global` isn't typed** — flip `__DEV__` through `globalThis as unknown as { __DEV__: boolean }`.
- **A query the first screen starts** needs `gcTime: Infinity` in App-level tests, or its timer keeps Jest alive.
- **Ignore `.claude/`** in `testPathIgnorePatterns` and `modulePathIgnorePatterns` — Claude Code's worktrees hold copies of the tests.
- **React Native's `AppState` export is a lazy getter** — spying on it inside `jest.isolateModules` can hit a different instance, so listener tests pass without testing anything. Reload with `jest.resetModules()`.

<!-- Add this project's own test facts as one bullet each. -->
