// The tech-dna rules a reviewer would otherwise have to catch by eye fail lint
// here instead (CLAUDE.md → Hard Rules; CI runs --max-warnings=0).

// tech-dna §12: config is read through getConfig() / useConfig(), never ENV.*
// directly. ENV.APP_ENV is exempt everywhere: it is fixed at build time.
const ENV_RESTRICTIONS = [
  {
    selector: "MemberExpression[object.name='ENV'][property.name!='APP_ENV']",
    message:
      'Read config via getConfig()/useConfig(), never ENV.* directly (tech-dna §12). ENV.* is allowed only in src/constants/configKeys.ts, plus ENV.APP_ENV anywhere.',
  },
  {
    selector: "VariableDeclarator[init.name='ENV'] > ObjectPattern",
    message:
      'Do not destructure ENV — read config via getConfig()/useConfig() (tech-dna §12).',
  },
];

// Style properties that take a size. In screens and components their value is
// never a raw number — it goes through a scale function (tech-dna §8). 0 is
// allowed.
const SIZE_KEYS =
  '/^(width|height|(min|max)(Width|Height)|top|bottom|left|right|start|end|inset|(margin|padding)(Top|Bottom|Left|Right|Horizontal|Vertical|Start|End)?|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|border(Top|Bottom)?(Left|Right|Start|End)?Radius|border(Top|Bottom|Left|Right|Start|End)?Width)$/';
const NUMBER = 'Literal[raw=/^\\d*\\.?\\d+$/][value!=0]';
const SIZE_MESSAGE =
  'Raw size number — use horizontalScale / verticalScale / moderateScale from the theme with the Figma value (tech-dna §8).';
const COLOUR_MESSAGE =
  'Colour literal — use a theme token via useThemeStyles; add one to the theme only if none has that hex (tech-dna §8).';

// react-native-config is read in exactly one place (tech-dna §12).
const CONFIG_IMPORT = {
  name: 'react-native-config',
  message:
    'Only src/constants/env.ts imports react-native-config — read config via getConfig()/useConfig().',
};
// Every tappable is the shared Pressable (tech-dna §8): React Native's own has
// no pressed feedback, so a tap feels dead.
const TAPPABLE_IMPORT = {
  name: 'react-native',
  importNames: [
    'Pressable',
    'TouchableOpacity',
    'TouchableHighlight',
    'TouchableWithoutFeedback',
    'TouchableNativeFeedback',
  ],
  message:
    "Use the shared Pressable from '@/components/core/pressable' (tech-dna §8).",
};

const UI_RESTRICTIONS = [
  ...ENV_RESTRICTIONS,
  {
    selector: `Property[key.name=${SIZE_KEYS}] > ${NUMBER}`,
    message: SIZE_MESSAGE,
  },
  {
    selector: `Property[key.name=${SIZE_KEYS}] > UnaryExpression > ${NUMBER}`,
    message: SIZE_MESSAGE,
  },
  {
    selector: `Property[key.name=${SIZE_KEYS}] > BinaryExpression > ${NUMBER}`,
    message: SIZE_MESSAGE,
  },
  {
    selector:
      'Literal[value=/^#([0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/]',
    message: COLOUR_MESSAGE,
  },
  {
    selector: 'Literal[value=/^(rgb|rgba|hsl|hsla)\\(/i]',
    message: COLOUR_MESSAGE,
  },
];

module.exports = {
  root: true,
  ignorePatterns: ['coverage/'],
  extends: [
    '@react-native',
    'plugin:import/recommended',
    'plugin:import/typescript',
  ],
  plugins: ['import'],
  settings: {
    'import/resolver': {
      typescript: {
        project: './tsconfig.json',
      },
      node: true,
    },
  },
  rules: {
    // tech-dna §1: external (react / react-native first) → builtin → internal
    // `@/**` → parent/sibling → type; alphabetised, newline between groups.
    'import/order': [
      'error',
      {
        groups: [
          ['external', 'builtin'],
          'internal',
          ['parent', 'sibling', 'index'],
          'type',
        ],
        pathGroups: [
          {
            pattern: 'react',
            group: 'external',
            position: 'before',
          },
          {
            pattern: 'react-native',
            group: 'external',
            position: 'before',
          },
          {
            pattern: '@/**',
            group: 'internal',
          },
        ],
        pathGroupsExcludedImportTypes: ['react', 'react-native'],
        'newlines-between': 'always',
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
      },
    ],
    'react-hooks/exhaustive-deps': 'warn',
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        ignoreRestSiblings: true,
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      },
    ],
    'no-void': ['warn', { allowAsStatement: true }],
    'no-restricted-syntax': ['error', ...ENV_RESTRICTIONS],
    'no-restricted-imports': [
      'error',
      { paths: [CONFIG_IMPORT, TAPPABLE_IMPORT] },
    ],
  },
  overrides: [
    {
      // The one file that reads react-native-config and declares ENV.
      files: ['src/constants/env.ts'],
      rules: { 'no-restricted-imports': 'off' },
    },
    {
      // The env tests assert every ENV key, which is the point of them.
      files: ['__tests__/constants/env.test.ts'],
      rules: { 'no-restricted-syntax': 'off' },
    },
    {
      // The files that may use React Native's Pressable (tech-dna §8): the
      // shared Pressable wraps it; a sheet's full-screen backdrop must not dim
      // on press. Add a dialog's file here if it draws its own backdrop.
      files: [
        'src/components/core/pressable/Pressable.tsx',
        'src/components/core/sheet/BottomSheet.tsx',
      ],
      rules: { 'no-restricted-imports': ['error', { paths: [CONFIG_IMPORT] }] },
    },
    {
      // The one home for raw ENV reads: it declares each key's env-backed
      // default (`default: () => ENV.X`).
      files: ['src/constants/configKeys.ts'],
      rules: { 'no-restricted-syntax': 'off' },
    },
    {
      // Screens and components: colours only from theme tokens, sizes only
      // through the scale functions (tech-dna §8).
      files: ['src/components/**/*.{ts,tsx}', 'src/screens/**/*.{ts,tsx}'],
      rules: {
        'react-native/no-color-literals': 'error',
        'no-restricted-syntax': ['error', ...UI_RESTRICTIONS],
      },
    },
  ],
};
