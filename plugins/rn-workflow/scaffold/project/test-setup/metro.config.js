const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

// USE_MOCK fixtures (tech-dna §1a). Metro does not tree-shake, so a production
// bundle would otherwise ship every fixture; there they resolve to Metro's
// built-in empty module instead. A production build never runs with USE_MOCK on.
const MOCKS_DIR = path.join(__dirname, 'src', 'mocks') + path.sep;

/**
 * Production bundles (`context.dev === false`) resolve anything under src/mocks
 * to an empty module; every other request resolves normally.
 *
 * @type {import('metro-resolver').CustomResolver}
 */
const resolveRequest = (context, moduleName, platform) => {
  // Inside a custom resolver, `context.resolveRequest` is Metro's default one.
  const resolution = context.resolveRequest(context, moduleName, platform);
  if (
    !context.dev &&
    resolution.type === 'sourceFile' &&
    resolution.filePath.startsWith(MOCKS_DIR)
  ) {
    return { type: 'empty' };
  }
  return resolution;
};

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: { resolveRequest },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
