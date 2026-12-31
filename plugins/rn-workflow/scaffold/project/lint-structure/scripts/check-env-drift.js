#!/usr/bin/env node
/**
 * Asserts that each .env.<env> file defines the same set of keys as the
 * committed .env.example, and that its APP_ENV names the env its filename
 * claims. Values are otherwise never read. With no local .env.<env> file it
 * warns but does not fail (they are gitignored).
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = '.env.example';

// Every .env.<env> present locally, so a new environment needs no edit here.
const findTargets = root =>
  fs
    .readdirSync(root)
    .filter(name => /^\.env\.[A-Za-z0-9_-]+$/.test(name) && name !== SOURCE)
    .sort();

// indexOf rather than split('='): values legitimately contain '=' (query
// strings, base64 tokens), and split would truncate them.
//
// The rest mirrors what dotenv and react-native-config's dotenv.gradle
// actually accept, so the APP_ENV assertion below compares like with like: an
// optional `export ` prefix, whitespace around '=', a quoted value, and an
// unquoted value trailed by an inline ' #' comment. Comparing the raw
// remainder would reject APP_ENV="prod" and `APP_ENV=prod # note`, both of which
// build correctly.
function parseEntries(file) {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#'))
    .map(l => {
      const i = l.indexOf('=');
      if (i === -1) return [l.replace(/^export\s+/, ''), ''];
      const key = l
        .slice(0, i)
        .replace(/^export\s+/, '')
        .trim();
      const raw = l.slice(i + 1).trim();
      // A quoted value keeps its content verbatim, '#' included.
      const quoted = /^(['"])([\s\S]*)\1$/.exec(raw);
      const value = quoted ? quoted[2] : raw.replace(/\s+#.*$/, '').trim();
      return [key, value];
    });
}

function checkEnvFiles({ root, source = SOURCE, targets = findTargets(root) }) {
  const expected = new Set(
    parseEntries(path.join(root, source)).map(([k]) => k),
  );
  const errors = [];
  const warnings = [];
  if (targets.length === 0) {
    warnings.push(
      `note: no .env.<env> file here (copy ${source} when you need one)`,
    );
  }

  for (const target of targets) {
    const file = path.join(root, target);
    const entries = parseEntries(file);
    const actual = new Set(entries.map(([k]) => k));
    const missing = [...expected].filter(k => !actual.has(k));
    const extra = [...actual].filter(k => !expected.has(k));
    if (missing.length)
      errors.push(`${target}: missing keys: ${missing.join(', ')}`);
    if (extra.length) errors.push(`${target}: extra keys: ${extra.join(', ')}`);

    // A wrong APP_ENV binds a build to the wrong environment. .env.* is
    // gitignored so CI never sees these files — this local check is the only
    // thing that can catch it.
    const expectedEnv = target.replace(/^\.env\./, '');
    if (actual.has('APP_ENV')) {
      const appEnv = entries.find(([k]) => k === 'APP_ENV')[1];
      if (appEnv !== expectedEnv) {
        errors.push(
          `${target}: APP_ENV is "${appEnv}", expected "${expectedEnv}"`,
        );
      }
    }
  }

  return { errors, warnings };
}

if (require.main === module) {
  if (!fs.existsSync(path.join(ROOT, SOURCE))) {
    console.error(`${SOURCE} is missing — commit one listing every env key.`);
    process.exit(1);
  }
  const { errors, warnings } = checkEnvFiles({ root: ROOT });
  warnings.forEach(w => console.warn(w));
  if (errors.length) {
    errors.forEach(e => console.error(e));
    console.error(
      '\nMake every .env.* key set match .env.example, and every APP_ENV match its filename.',
    );
    process.exit(1);
  }
}

module.exports = { checkEnvFiles };
