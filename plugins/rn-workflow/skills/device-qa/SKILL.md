---
name: device-qa
description: How to verify a React Native app on an iOS simulator, Android emulator or phone from the terminal — JS logs, querying the running app through Metro's inspector, taps, screenshots and measurement, and TalkBack / 3-button / font-scale / reduce-motion / location setups, plus release-build checks. Use when driving the real app at QA (Gate B), proving a fix on device, or measuring against Figma.
---

# Device QA

Replace `<app-id>` (applicationId / bundle id), `<port>` (this project's Metro port), `<udid>` (simulator) and `<name>` (iOS app name) with real values from the project — read them, don't guess. **Put every device setting back when you finish**, and ask before clearing app data or uninstalling on someone's phone.

## Logs

- **Newer React Native doesn't forward JS `console.*` to the Metro terminal.** Android: `adb logcat -c`, reproduce, then `adb logcat -d | grep ReactNativeJS`. iOS: JS logs don't reach `simctl log show` — prove JS behaviour on Android or query the app (below). Native iOS lines: `xcrun simctl spawn <udid> log show --predicate 'process == "<name>"'`.
- Relaunch: `adb shell am force-stop <app-id> && adb shell am start -n <app-id>/.MainActivity`; iOS `xcrun simctl terminate|launch <udid> <app-id>`.

## Query the running app (debug builds)

- `curl localhost:<port>/json/list` lists targets with a `webSocketDebuggerUrl`. **Pick the target by device name** — a teammate's phone can be on your Metro too.
- Connect with Node's `WebSocket(url, { headers: { Origin: 'http://localhost:<port>' } })` (without `Origin` it closes) and send `Runtime.evaluate`. **Hermes ignores `awaitPromise`:** park the result on a global, read it in a second call, then delete it.
- Good for config values, store state and navigation. **Judge loaders and press feedback with real taps**, not by calling handlers — those batch busy on and off into one render.

## Taps

- **Android:** `testID` is the uiautomator `resource-id`. Remove the old `/sdcard/window_dump.xml`, run `uiautomator dump`, read the node's `bounds`, then `adb shell input tap <x> <y>`. The dump's order is TalkBack's reading order. It can't capture a screen that never stops animating.
- **iOS** has no built-in tap tool: find the fiber by `testID` through the inspector and call its handler, or ask the developer to tap — one tap per question.

## Screenshots and measurement

- `adb exec-out screencap -p > shot.png` · `xcrun simctl io <udid> screenshot shot.png`. A resizable or multi-display emulator needs `-d <id>` (`adb shell dumpsys SurfaceFlinger --display-id`).
- **Measure from the pixels, not by eye:** divide by the device's density (iOS ×3 on most phones). Compare on a phone the size of the Figma frame — on any other, sizes are scaled on purpose.
- **Animations:** record (`xcrun simctl io <udid> recordVideo out.mp4`, stop with Ctrl-C; `adb shell screenrecord /sdcard/x.mp4`) and extract frames.
- **Is a video playing?** Two screenshots about 1 s apart, compare the slot.
- **Jank:** `adb shell dumpsys gfxinfo <app-id> reset`, drive the taps, then read janky frames and percentiles — on a release build.

## Device setups

| Check | Turn on | Put back |
| ----- | ------- | -------- |
| 3-button navigation | `adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton` | `adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural` |
| Largest text (Android) | `adb shell settings put system font_scale 2.0`, then relaunch | `… font_scale 1.0` |
| Largest text (iOS) | `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large`, then relaunch | `… content_size large` |
| Reduce motion (Android) | set `animator_duration_scale`, `transition_animation_scale`, `window_animation_scale` to `0` (`settings put global`) | set each to `1` |
| TalkBack | `settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService` + `settings put secure accessibility_enabled 1` | `settings delete secure enabled_accessibility_services` + `accessibility_enabled 0` |
| Location (iOS) | `xcrun simctl location <udid> set <lat>,<lng>` · `xcrun simctl privacy <udid> grant\|revoke\|reset location <app-id>` | `reset` |

- **Change the font size once while the app is open too** — it recreates the Android activity, which is where missing native setup crashes.
- VoiceOver order can't be read from the terminal. Report it as checked by hand or "not checked".
- `pm clear` also wipes the debug Metro host. An iOS reinstall keeps Keychain items.

## Builds

- **Another project's Metro may hold port 8081** — a debug build then loads the wrong app ("… has not been registered"). Check `lsof -iTCP:8081 -sTCP:LISTEN` and that process's folder. Don't kill it; run this project's Metro on another port (`--port`, plus `adb reverse tcp:<port> tcp:<port>` on Android).
- **Fast Refresh can lie** after adding hooks or worklets — cold-start before judging.
- **A release build strips `src/mocks/`** — a screen that only has mock data is empty there; that isn't a bug.
- Test release builds for R8, signing and performance: debug builds hide all three.
- Remove any temporary QA code before presenting the change.
