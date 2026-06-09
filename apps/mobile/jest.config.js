/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/tests/**/*.test.{ts,tsx}', '**/src/**/*.test.{ts,tsx}'],
  transformIgnorePatterns: [
    // Mirror jest-expo's pnpm-aware allowlist, plus our workspace packages.
    // The `.pnpm` entry is critical: pnpm nests real packages under
    // `node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>/`, and the default RN
    // pattern would skip that whole tree.
    '/node_modules/(?!(\\.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|@sentry/react-native|native-base|react-native-svg|@supabase/.*|@expense/.*))',
    '/node_modules/react-native-reanimated/plugin/',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
}
