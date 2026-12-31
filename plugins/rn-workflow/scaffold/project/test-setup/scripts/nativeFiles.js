// Shared by the native config tests: finds the app's native files whatever the
// project is called.
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');

const exists = path => existsSync(join(ROOT, path));
const read = path => readFileSync(join(ROOT, path), 'utf8');

/** Source without comments, so a commented-out line never counts. */
const code = path =>
  read(path)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

const only = (found, what) => {
  if (found.length !== 1) {
    throw new Error(`expected one ${what}, found ${found.length}`);
  }
  return found[0];
};

const xcodeproj = only(
  readdirSync(join(ROOT, 'ios')).filter(name => name.endsWith('.xcodeproj')),
  'ios/*.xcodeproj',
);
const APP = `ios/${xcodeproj.replace('.xcodeproj', '')}`;
const MAIN = 'android/app/src/main';

const kotlin = name =>
  `${MAIN}/java/${only(
    readdirSync(join(ROOT, MAIN, 'java'), { recursive: true })
      .map(String)
      .filter(file => file.endsWith(name)),
    name,
  )}`;

module.exports = {
  ROOT,
  exists,
  read,
  code,
  kotlin,
  PBXPROJ: `ios/${xcodeproj}/project.pbxproj`,
  PLIST: `${APP}/Info.plist`,
  APP_DELEGATE: `${APP}/AppDelegate.swift`,
  MANIFEST: `${MAIN}/AndroidManifest.xml`,
  STYLES: `${MAIN}/res/values/styles.xml`,
  EXTRACTION_RULES: `${MAIN}/res/xml/data_extraction_rules.xml`,
};
