/**
 * @jest-environment node
 */
// No app data leaves the phone in a backup or a device transfer (tech-dna §22).
// Each guard is a line of native config that an upgrade or a stray edit can drop
// with no error.
const {
  APP_DELEGATE,
  EXTRACTION_RULES,
  MANIFEST,
  code,
  exists,
} = require('../../scripts/nativeFiles');

// Every storage domain Android's backup knows.
const DOMAINS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
];

const applicationTag = () => code(MANIFEST).match(/<application\b[^>]*>/)?.[0];

const section = name =>
  code(EXTRACTION_RULES).match(
    new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`),
  )?.[1];

describe('Android backup and device transfer', () => {
  it('keeps allowBackup off for Android 11 and lower', () => {
    expect(applicationTag()).toMatch(/android:allowBackup="false"/);
  });

  it('points Android 12+ at the data extraction rules', () => {
    expect(applicationTag()).toMatch(
      /android:dataExtractionRules="@xml\/data_extraction_rules"/,
    );
  });

  describe.each(['cloud-backup', 'device-transfer'])('<%s>', name => {
    it.each(DOMAINS)('excludes the whole %s domain', domain => {
      expect(section(name)).toMatch(
        new RegExp(`<exclude\\s+domain="${domain}"\\s+path="\\."\\s*/>`),
      );
    });

    it('includes nothing', () => {
      expect(section(name)).not.toMatch(/<include\b/);
    });
  });
});

// react-native-mmkv keeps its store in Documents/mmkv, which iCloud backs up.
const MMKV_IOS =
  'node_modules/react-native-mmkv/ios/HybridMMKVPlatformContext.swift';
const describeWithMMKV = exists('node_modules/react-native-mmkv')
  ? describe
  : describe.skip;

describeWithMMKV('iOS iCloud backup of the MMKV store', () => {
  it('marks the folder excluded at every launch', () => {
    const launch = code(APP_DELEGATE).match(
      /didFinishLaunchingWithOptions[\s\S]*?\n {2}\}/,
    )?.[0];
    expect(launch).toMatch(/excludeStoreFromBackup\(\)/);
  });

  it('creates the folder if needed, then sets isExcludedFromBackup on it', () => {
    const source = code(APP_DELEGATE);
    expect(source).toMatch(/for:\s*\.documentDirectory/);
    expect(source).toMatch(/appendingPathComponent\("mmkv"/);
    expect(source).toMatch(/withIntermediateDirectories:\s*true/);
    expect(source).toMatch(/isExcludedFromBackup\s*=\s*true/);
    expect(source).toMatch(/setResourceValues\(/);
  });

  // Fails if a library update moves the store out of the folder we mark.
  it('still finds the store in Documents/mmkv', () => {
    const context = code(MMKV_IOS);
    expect(context).toMatch(/return \.documentDirectory/);
    expect(context).toMatch(/appendingPathComponent\("mmkv"/);
  });
});
