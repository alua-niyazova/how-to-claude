// Expo's flat-config preset for ESLint v9+.
// https://docs.expo.dev/guides/using-eslint/
import expoConfig from 'eslint-config-expo/flat.js'

export default [
  ...expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'ios/*', 'android/*', 'web-build/*'],
  },
  {
    // Test files need two workarounds for the jest-expo runtime that the
    // standard rules flag:
    //   1) jest-expo runs CJS without --experimental-vm-modules, so we use
    //      require() instead of dynamic import() to load the SUT after the
    //      jest.mock() calls.
    //   2) jest.mock() must be set up BEFORE the SUT is loaded, so several
    //      statements (process.env assignments, mock definitions) sit above
    //      the require() call — triggering import/first.
    // Both are intentional and project-wide for mobile tests.
    files: ['tests/**', 'src/**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'import/first': 'off',
    },
  },
]
