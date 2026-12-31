/**
 * @jest-environment node
 */
// The app's theme, rotation and device locks (tech-dna §8, §21). Each one is a
// line of native config that an upgrade or a stray edit can drop with no error:
// the app just starts following the phone's theme or rotation again.
const { readdirSync } = require('node:fs');
const { join } = require('node:path');

const {
  MANIFEST,
  PBXPROJ,
  PLIST,
  ROOT,
  STYLES,
  code,
  exists,
  kotlin,
  read,
} = require('../../scripts/nativeFiles');

// What this app locks. Turn one off only when the app really supports the
// other mode, and record the decision as an ADR.
const LOCKS = { light: true, portrait: true, phoneOnly: true };

const describeIf = locked => (locked ? describe : describe.skip);

const plistValue = key => {
  const value = code(PLIST).match(
    new RegExp(
      `<key>${key}</key>\\s*(<string>[^<]*</string>|<array>[\\s\\S]*?</array>)`,
    ),
  )?.[1];
  return [...(value ?? '').matchAll(/<string>([^<]*)<\/string>/g)].map(
    match => match[1],
  );
};

const appTheme = () => {
  const [, parent, body] =
    code(STYLES).match(
      /<style name="AppTheme" parent="([^"]+)">([\s\S]*?)<\/style>/,
    ) ?? [];
  return { parent, body };
};

const onCreate = file =>
  code(kotlin(file)).match(
    /override fun onCreate\([^)]*\) \{([\s\S]*?)\n {2}\}/,
  )?.[1] ?? '';

describeIf(LOCKS.light)('light only', () => {
  it('iOS forces the light interface style', () => {
    expect(plistValue('UIUserInterfaceStyle')).toEqual(['Light']);
  });

  it('the Android theme does not follow night mode', () => {
    expect(appTheme().parent).toMatch(/\.Light\./);
    expect(appTheme().parent).not.toMatch(/DayNight/);
  });

  // Light themes opt into Force Dark: without this the system darkens the app.
  it('the Android theme turns Force Dark off', () => {
    expect(appTheme().body).toMatch(
      /<item name="android:forceDarkAllowed"[^>]*>false<\/item>/,
    );
  });

  it('Android forces light mode before React Native loads', () => {
    const body = onCreate('MainApplication.kt');
    const nightMode = body.indexOf(
      'setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)',
    );
    expect(nightMode).toBeGreaterThan(-1);
    expect(nightMode).toBeLessThan(body.indexOf('loadReactNative(this)'));
  });
});

describeIf(LOCKS.portrait)('portrait only', () => {
  it('iOS supports portrait only', () => {
    expect(plistValue('UISupportedInterfaceOrientations')).toEqual([
      'UIInterfaceOrientationPortrait',
    ]);
  });

  it('Android asks for portrait before super.onCreate', () => {
    const body = onCreate('MainActivity.kt');
    const portrait = body.indexOf(
      'requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT',
    );
    expect(portrait).toBeGreaterThan(-1);
    expect(portrait).toBeLessThan(body.indexOf('super.onCreate('));
  });

  it('the Android manifest sets no second orientation', () => {
    expect(code(MANIFEST)).not.toContain('android:screenOrientation');
  });

  // Once one screen sets react-native-screens' `orientation`, every screen
  // without it is unlocked and the whole app rotates.
  it('no screen sets the native-stack orientation option', () => {
    const sources = exists('src')
      ? readdirSync(join(ROOT, 'src'), { recursive: true })
          .map(String)
          .filter(file => /\.tsx?$/.test(file))
          .filter(file => /\borientation\s*:/.test(code(join('src', file))))
      : [];
    expect(sources).toEqual([]);
  });
});

describeIf(LOCKS.phoneOnly)('iPhone only', () => {
  it('every build configuration targets iPhone', () => {
    const families = [
      ...read(PBXPROJ).matchAll(/TARGETED_DEVICE_FAMILY = ([^;]+);/g),
    ].map(match => match[1].trim());
    expect(new Set(families)).toEqual(new Set(['1']));
  });

  it('Info.plist has no iPad orientations', () => {
    expect(plistValue('UISupportedInterfaceOrientations~ipad')).toEqual([]);
  });
});
