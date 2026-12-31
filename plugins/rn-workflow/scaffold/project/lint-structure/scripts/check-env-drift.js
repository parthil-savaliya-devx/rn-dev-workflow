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

// Only the first '=' splits a line: values legitimately contain '=' (query
// strings, base64 tokens).
//
// The rest mirrors what dotenv and react-native-config's dotenv.gradle
// actually accept, so the APP_ENV assertion below compares like with like: an
// optional `export ` prefix, whitespace around '=', a quoted value, and an
// unquoted value trailed by an inline ' #' comment. Comparing the raw
// remainder would reject APP_ENV="prod" and `APP_ENV=prod # note`, both of which
// build correctly.
//
// A quoted value may span lines (a private key): those lines belong to the key
// above. Any other line that isn't KEY=value is reported by number only, never
// by content — it may be part of a secret.
function parseEntries(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const entries = [];
  const invalid = [];
  for (let n = 0; n < lines.length; n += 1) {
    const line = lines[n].trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line,
    );
    if (!match) {
      invalid.push(n + 1);
      continue;
    }
    const [, key, raw] = match;
    const quote = /^['"]/.exec(raw)?.[0];
    if (quote && !raw.includes(quote, 1)) {
      const end = lines.findIndex((l, at) => at > n && l.includes(quote));
      if (end === -1) invalid.push(n + 1);
      else n = end;
      entries.push([key, '']);
      continue;
    }
    // A quoted value keeps its content verbatim, '#' included.
    const value = quote
      ? raw.slice(1, raw.indexOf(quote, 1))
      : raw.replace(/\s+#.*$/, '').trim();
    entries.push([key, value]);
  }
  return { entries, invalid };
}

function checkEnvFiles({ root, source = SOURCE, targets = findTargets(root) }) {
  const errors = [];
  const parse = name => {
    const { entries, invalid } = parseEntries(path.join(root, name));
    invalid.forEach(n => errors.push(`${name}:${n}: not a KEY=value line`));
    return entries;
  };
  const expected = new Set(parse(source).map(([k]) => k));
  const warnings = [];
  if (targets.length === 0) {
    warnings.push(
      `note: no .env.<env> file here (copy ${source} when you need one)`,
    );
  }

  for (const target of targets) {
    const entries = parse(target);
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
        errors.push(`${target}: APP_ENV must be "${expectedEnv}"`);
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
