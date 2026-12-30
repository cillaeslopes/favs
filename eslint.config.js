// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'coverage/*', 'example/*']),
  expoConfig,
  eslintPluginPrettierRecommended,
  // Must come after the Prettier config, which turns it off.
  { rules: { curly: ['error', 'all'] } },
  {
    // Architecture boundaries — see docs/decisions/0002-architecture.md
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/!(app)/**/*',
              from: './src/app',
              message: 'Only routes may import from src/app.',
            },
            {
              target: [
                './src/components',
                './src/theme',
                './src/lib',
                './src/hooks',
                './src/i18n',
              ],
              from: './src/features',
              message: 'Shared layers must not depend on features.',
            },
          ],
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Text'],
              message:
                "Use Text from '@/components/ui' so the app font is applied.",
            },
          ],
          patterns: [
            {
              group: ['@/features/*/*'],
              message:
                'Import a feature through its public API: @/features/<name>.',
            },
          ],
        },
      ],
    },
  },
  {
    // Colors live only in src/theme — see src/theme/index.ts
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message: "Hard-coded color: use a token from '@/theme' (colors.*).",
        },
        {
          selector: 'Literal[value=/^(?:rgb|hsl)a?\\(/]',
          message: "Hard-coded color: use a token from '@/theme' (colors.*).",
        },
      ],
    },
  },
  {
    // UI text must come from translations — see src/i18n and AGENTS.md (Internationalization).
    // Catches literal text in JSX children; strings passed through props must use t() by convention.
    files: ['src/**/*.tsx'],
    ignores: ['**/test/**'],
    rules: {
      'react/jsx-no-literals': ['error', { noStrings: false }],
    },
  },
])
