// src/'s layout (tech-dna §1, §1b, §1c). A file in the wrong place builds and
// runs fine — the next person just looks for it somewhere else, and the folders
// drift back into long flat lists. Each check prints the paths that break it.
// A new feature area is a deliberate change: add it to AREAS below and to
// tech-dna §1c (.claude/rules/structure.md has the checklist).
const { existsSync, readFileSync, readdirSync, statSync } = require('node:fs');
const { join, relative, sep } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const SRC = join(ROOT, 'src');

// The feature areas the layered folders group by, plus shared/. Add one line
// per new area (`'cart'`), on purpose.
const AREAS = ['shared', 'app'];
// services/ is grouped by job, not by screen.
const SERVICE_JOBS = ['boundary', 'device', 'app', 'api', 'analytics'];
const LAYERED = {
  hooks: AREAS,
  utils: AREAS,
  mappers: AREAS,
  schemas: AREAS,
  mocks: [...AREAS, 'assets'],
  services: SERVICE_JOBS,
};
// Kept flat on purpose (tech-dna §1c).
const FLAT = ['constants', 'store', 'types'];

// A layer a young project doesn't have yet is simply empty.
const list = dir => (existsSync(dir) ? readdirSync(dir) : []);
const isDir = path => statSync(path).isDirectory();
const walk = dir =>
  list(dir).flatMap(name => {
    const full = join(dir, name);
    return isDir(full) ? [full, ...walk(full)] : [full];
  });
const rel = path => relative(ROOT, path).split(sep).join('/');
const isCode = path => /\.tsx?$/.test(path) && !path.endsWith('.d.ts');

const entries = walk(SRC);
const codeFiles = entries.filter(isCode);
const dirs = entries.filter(isDir);
const childDirs = dir => list(dir).filter(name => isDir(join(dir, name)));

/** Source without comments, so a commented-out import never counts. */
const code = path =>
  readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

describe('src/ layout (tech-dna §1c)', () => {
  it.each(Object.keys(LAYERED))(
    '%s/ holds only its barrel at the root — every file sits in an area folder',
    layer => {
      const loose = list(join(SRC, layer)).filter(
        name => name !== 'index.ts' && !isDir(join(SRC, layer, name)),
      );
      expect(loose).toEqual([]);
    },
  );

  it.each(Object.entries(LAYERED))(
    '%s/ uses only the known area folders — a new area goes in AREAS and tech-dna §1c',
    (layer, allowed) => {
      expect(
        childDirs(join(SRC, layer)).filter(name => !allowed.includes(name)),
      ).toEqual([]);
    },
  );

  it.each(FLAT)('%s/ stays flat', folder => {
    expect(childDirs(join(SRC, folder))).toEqual([]);
  });

  it('gives every folder with code a barrel (index.ts)', () => {
    const missing = dirs
      .filter(
        dir =>
          readdirSync(dir).some(name => isCode(join(dir, name))) &&
          !existsSync(join(dir, 'index.ts')),
      )
      .map(rel);
    expect(missing).toEqual([]);
  });

  it('gives every hook and util a test at the same path under __tests__/', () => {
    const untested = codeFiles
      .map(rel)
      .filter(path => /^src\/(hooks|utils)\//.test(path))
      .filter(path => !path.endsWith('/index.ts'))
      .map(path => path.replace(/^src\//, '').replace(/\.tsx?$/, ''))
      .filter(
        stem =>
          !['.test.ts', '.test.tsx'].some(ext =>
            existsSync(join(ROOT, '__tests__', stem + ext)),
          ),
      );
    expect(untested).toEqual([]);
  });

  it('keeps a screen folder to <Name>Screen.tsx and its barrel', () => {
    const extra = childDirs(join(SRC, 'screens')).flatMap(name =>
      readdirSync(join(SRC, 'screens', name))
        .filter(file => file !== 'index.ts' && file !== `${name}Screen.tsx`)
        .map(file => `src/screens/${name}/${file}`),
    );
    expect(extra).toEqual([]);
  });

  it('has core components import hooks, utils, services and each other by leaf path, never a barrel', () => {
    const offenders = codeFiles
      .filter(path => rel(path).startsWith('src/components/core/'))
      .filter(path =>
        /from '@\/(hooks|utils|services|components\/core)'/.test(code(path)),
      )
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it("never has one area's components import another area's — promote the shared one to core/", () => {
    const offenders = codeFiles
      .filter(path => /^src\/components\/(?!core\/|sections\/)/.test(rel(path)))
      .flatMap(path => {
        const area = rel(path).split('/')[2];
        return [...code(path).matchAll(/from '@\/components\/([A-Za-z]+)/g)]
          .map(match => match[1])
          .filter(target => !['core', 'sections', area].includes(target))
          .map(target => `${rel(path)} → components/${target}`);
      });
    expect(offenders).toEqual([]);
  });

  it('never has a hooks, utils, services, mappers or schemas file import its own barrel', () => {
    const offenders = codeFiles
      .filter(path =>
        /^src\/(hooks|utils|services|mappers|schemas)\//.test(rel(path)),
      )
      .filter(path =>
        new RegExp(`from '@/${rel(path).split('/')[1]}'`).test(code(path)),
      )
      .map(rel);
    expect(offenders).toEqual([]);
  });
});
