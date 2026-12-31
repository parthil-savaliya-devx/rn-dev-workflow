module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  // Claude Code's worktrees (`.claude/worktrees/`) hold copies of the tests.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.claude/'],
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
  // Never `passWithNoTests`: a run that finds no tests must fail.
  // Once there is real code, add `coverageThreshold` floors about two points
  // under the measured values. Raise them over time, never lower them to make a
  // branch pass (tech-dna §14).
  //
  // Packages that ship untranspiled code: add one here when Jest fails on
  // "Unexpected token 'export'".
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-[^/]+|@shopify/flash-list|@tanstack)/)',
  ],
};
