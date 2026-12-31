/**
 * @jest-environment node
 */
const path = require('node:path');

const config = require('../../metro.config');

const ROOT = path.join(__dirname, '..', '..');
const MOCK_FILE = path.join(ROOT, 'src', 'mocks', 'homePage.ts');
const APP_FILE = path.join(ROOT, 'src', 'hooks', 'useThing.ts');

// Stands in for Metro's default resolver, which a custom resolver receives as
// `context.resolveRequest`.
const contextFor = (dev, filePath) => ({
  dev,
  resolveRequest: jest.fn(() => ({ type: 'sourceFile', filePath })),
});

describe('metro resolveRequest', () => {
  const { resolveRequest } = config.resolver;

  it('resolves a fixture under src/mocks to the empty module in a production bundle', () => {
    expect(
      resolveRequest(
        contextFor(false, MOCK_FILE),
        '@/mocks/home/homePage',
        'ios',
      ),
    ).toEqual({ type: 'empty' });
  });

  it('keeps fixtures in a development bundle', () => {
    expect(
      resolveRequest(
        contextFor(true, MOCK_FILE),
        '@/mocks/home/homePage',
        'ios',
      ),
    ).toEqual({ type: 'sourceFile', filePath: MOCK_FILE });
  });

  it('resolves everything else normally in a production bundle', () => {
    const context = contextFor(false, APP_FILE);
    expect(resolveRequest(context, './useThing', 'android')).toEqual({
      type: 'sourceFile',
      filePath: APP_FILE,
    });
    expect(context.resolveRequest).toHaveBeenCalledWith(
      context,
      './useThing',
      'android',
    );
  });
});
