// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'coverage/*', 'example/*']),
  expoConfig,
  eslintPluginPrettierRecommended,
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
              target: ['./src/components', './src/theme', './src/lib', './src/hooks'],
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
              message: "Use Text from '@/components/ui' so the app font is applied.",
            },
          ],
          patterns: [
            {
              group: ['@/features/*/*'],
              message: 'Import a feature through its public API: @/features/<name>.',
            },
          ],
        },
      ],
    },
  },
]);
