# Native settings behind the native tests

Read by `/init-dna` for the `test-setup` group; not copied into the project. Every edit here is under `ios/` or `android/`: **show it first and apply it only on a yes**, one block at a time. Keep whatever the project's file already has. Afterwards build both apps once: Jest reads these files, it doesn't compile them.

## No app data in backups (always)

**Android** — the group copies `res/xml/data_extraction_rules.xml`. In `AndroidManifest.xml`, `<application>` needs both:

```xml
android:allowBackup="false"
android:dataExtractionRules="@xml/data_extraction_rules"
```

**iOS** — only with `react-native-mmkv`, in `AppDelegate.swift`. Call it first in `didFinishLaunchingWithOptions`; it runs on every launch because some file operations reset the flag.

```swift
import os // with the other imports

    excludeStoreFromBackup() // first line of didFinishLaunchingWithOptions

  private func excludeStoreFromBackup() {
    do {
      var folder = try FileManager.default
        .url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        .appendingPathComponent("mmkv", isDirectory: true)
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try folder.setResourceValues(values)
    } catch {
      Logger(subsystem: Bundle.main.bundleIdentifier ?? "app", category: "storage")
        .error("Could not exclude the store from backup: \(error.localizedDescription, privacy: .public)")
    }
  }
```

## Light only (`LOCKS.light`)

- `Info.plist`: `<key>UIUserInterfaceStyle</key><string>Light</string>`
- `styles.xml`, `AppTheme`: parent `Theme.AppCompat.Light.NoActionBar`, plus

  ```xml
  <item name="android:forceDarkAllowed" tools:targetApi="q">false</item>
  ```

  and `xmlns:tools="http://schemas.android.com/tools"` on `<resources>`.
- `MainApplication.kt`, in `onCreate` before `loadReactNative(this)`:

  ```kotlin
  AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO) // import androidx.appcompat.app.AppCompatDelegate
  ```

## Portrait only (`LOCKS.portrait`)

- `Info.plist`: `UISupportedInterfaceOrientations` holds only `UIInterfaceOrientationPortrait`.
- `MainActivity.kt`. The fragment factory line is needed with react-native-screens whatever the locks are (tech-dna §21):

  ```kotlin
  import android.content.pm.ActivityInfo
  import android.os.Bundle
  import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory

  override fun onCreate(savedInstanceState: Bundle?) {
    supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
    requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    super.onCreate(savedInstanceState)
  }
  ```

Android 16+ ignores this lock on tablets and unfolded foldables.

## iPhone only (`LOCKS.phoneOnly`)

- `TARGETED_DEVICE_FAMILY = 1` in every build configuration — set it in Xcode (target → General → Supported Destinations), not by hand.
- Remove `UISupportedInterfaceOrientations~ipad` from `Info.plist`.
